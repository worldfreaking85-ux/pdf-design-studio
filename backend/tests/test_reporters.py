"""End-to-end tests for the reporter link, device-lock selfie registration, security alerts, and news submission."""
import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.db.tables import Base
from app.routes import reporters


@pytest.mark.asyncio
async def test_reporter_link_security_and_submission_flow(tmp_path, monkeypatch):
    db_file = tmp_path / "test_reporters.db"
    test_engine = create_async_engine(f"sqlite+aiosqlite:///{db_file}")
    test_session = async_sessionmaker(test_engine, expire_on_commit=False)
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    monkeypatch.setattr(reporters, "Session", test_session)

    test_app = FastAPI()
    test_app.include_router(reporters.router)

    async with AsyncClient(transport=ASGITransport(app=test_app), base_url="http://test") as client:
        # 1. Editor generates invite link
        res = await client.post(
            "/api/reporters/link",
            json={"email": "editor@newsdesk.in", "editionName": "NewsDesk Daily"},
        )
        assert res.status_code == 200
        token = res.json()["token"]
        assert token

        # 2. Portal HTML loads cleanly
        html_res = await client.get(f"/submit/{token}")
        assert html_res.status_code == 200
        assert "NewsDesk Reporter Portal" in html_res.text

        # 3. Reporter 1 registers from Device A with mandatory selfie
        reg = await client.post(
            f"/api/portal/{token}/register",
            json={
                "deviceId": "dev_mobile_A",
                "deviceInfo": "Android Chrome",
                "name": "Ramesh",
                "phone": "9876543210",
                "email": "ramesh@news.in",
                "area": "Guntur",
                "selfieData": "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
            },
        )
        assert reg.status_code == 200
        rep_id = reg.json()["reporterId"]
        assert reg.json()["status"] == "pending"

        # 4. Pending reporter cannot submit news yet
        blocked = await client.post(
            f"/api/portal/{token}/submit",
            json={
                "submissionId": "sub_1",
                "deviceId": "dev_mobile_A",
                "title": "Test Title",
                "body": "Test news body",
                "images": [],
            },
        )
        assert blocked.status_code == 403

        # 5. Another mobile (Device B) opens the same link -> triggers Security Alert!
        status_b = await client.get(f"/api/portal/{token}/status?device_id=dev_mobile_B")
        assert status_b.status_code == 200
        assert status_b.json()["status"] == "unregistered"

        # 6. Editor approves Reporter 1
        approve = await client.post(f"/api/reporters/{rep_id}/decision", json={"status": "approved"})
        assert approve.status_code == 200
        assert approve.json()["status"] == "approved"

        # 7. Approved Reporter 1 submits news + compressed photo from Device A
        submit = await client.post(
            f"/api/portal/{token}/submit",
            json={
                "submissionId": "sub_1",
                "deviceId": "dev_mobile_A",
                "title": "గుంటూరులో కొత్త ఫ్లైఓవర్ ప్రారంభం",
                "subtitle": "ట్రాఫిక్ సమస్యకు పరిష్కారం",
                "body": "గుంటూరు నగరంలో కొత్త ఫ్లైఓవర్ నేడు ప్రారంభమైంది.",
                "images": ["data:image/jpeg;base64,/9j/4AAQSkZJRg=="],
            },
        )
        assert submit.status_code == 200

        # 8. Editor overview shows Reporter 1, Security Alert for Device B, and the submitted news
        ov = await client.get("/api/reporters/overview?email=editor@newsdesk.in")
        assert ov.status_code == 200
        body = ov.json()
        assert any(r["id"] == rep_id and r["status"] == "approved" for r in body["reporters"])
        assert len(body["alerts"]) >= 1
        assert any(s["id"] == "sub_1" and len(s["images"]) == 1 for s in body["submissions"])

    await test_engine.dispose()
