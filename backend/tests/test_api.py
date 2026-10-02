import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.config import settings
from app.routes.auth import LoginRequest, RegisterRequest


@pytest.mark.asyncio
async def test_health_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        res = await ac.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["ok"] is True
    assert "fake_llm" in data
    assert "layout_detection" in data


def test_auth_models_validation():
    # Valid login request
    req = LoginRequest(email="editor@newsdesk.com", password="secretpassword")
    assert req.email == "editor@newsdesk.com"
    assert req.remember_me is True

    # Valid register request
    reg = RegisterRequest(name="Chief Editor", email="chief@newsdesk.com", password="secretpassword")
    assert reg.name == "Chief Editor"
    assert reg.role == "Editor"


def test_config_defaults():
    assert settings.port == 8765
    assert settings.host == "127.0.0.1"
    assert isinstance(settings.fake_llm, bool)


def test_telugu_sanitizer():
    from app.learning.clean import sanitize_telugu

    # Test joining broken auxiliary verbs
    assert sanitize_telugu("ప్రారంభించ నున్నట్లు") == "ప్రారంభించనున్నట్లు"
    assert sanitize_telugu("పాల్గొ న్నారు") == "పాల్గొన్నారు"
    assert sanitize_telugu("తీసుకు న్నారు") == "తీసుకున్నారు"
    assert sanitize_telugu("వెల్లడించా రు") == "వెల్లడించారు"
    assert sanitize_telugu("జరిగా యి") == "జరిగాయి"
    # Test zero-width space stripping
    assert sanitize_telugu("తెలుగు\u200Bవార్తలు") == "తెలుగువార్తలు"


def test_adaptive_plan_schema():
    from app.schemas import StoryPlan, PagePlan

    story = StoryPlan(
        id="art-1",
        importance=10,
        category="politics",
        headline="భారత్-అమెరికా రక్షణ ఒప్పందం",
        summary="రక్షణ ఒప్పందం",
        related=[],
        composition="lead",
        image_treatment="full_width",
        columns_recommended=6,
        layout_intent="Hero lead story spanning across the top columns",
    )
    plan = PagePlan(
        lead_id="art-1",
        stories=[story],
        front=["art-1"],
        model="gpt-4o",
        edition_mode="lead_dominant",
        intent_notes=["Lead dominant edition with strong hero political story"],
    )
    assert plan.edition_mode == "lead_dominant"
    assert plan.stories[0].composition == "lead"
    assert plan.stories[0].columns_recommended == 6
