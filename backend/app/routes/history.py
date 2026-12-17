"""Per-user newspaper history endpoints."""
from typing import Any

from fastapi import APIRouter, Query
from pydantic import BaseModel
from sqlalchemy import delete, select

from app.db.database import Session
from app.db.tables import PaperHistory

router = APIRouter(prefix="/history", tags=["history"])


class HistoryUpsertPayload(BaseModel):
    email: str
    id: str
    title: str
    pageCount: int = 1
    newsCount: int = 0
    updatedAt: int
    doc: dict[str, Any]
    assets: dict[str, Any] = {}


@router.get("")
async def list_history(email: str = Query(..., min_length=1)) -> dict[str, Any]:
    clean_email = email.strip().lower()
    async with Session() as session:
        rows = (
            await session.execute(
                select(PaperHistory)
                .where(PaperHistory.user_email == clean_email)
                .order_by(PaperHistory.updated_at.desc())
                .limit(30)
            )
        ).scalars().all()
        return {
            "entries": [
                {
                    "id": r.paper_id,
                    "title": r.title,
                    "updatedAt": r.updated_at,
                    "pageCount": r.page_count,
                    "newsCount": r.news_count,
                    "doc": r.data.get("doc"),
                    "assets": r.data.get("assets", {}),
                }
                for r in rows
                if isinstance(r.data, dict) and r.data.get("doc")
            ]
        }


@router.put("")
async def upsert_history(payload: HistoryUpsertPayload) -> dict[str, bool]:
    clean_email = payload.email.strip().lower()
    row_id = f"{clean_email}::{payload.id}"
    async with Session() as session:
        existing = await session.get(PaperHistory, row_id)
        if existing:
            existing.title = payload.title[:300]
            existing.page_count = payload.pageCount
            existing.news_count = payload.newsCount
            existing.updated_at = payload.updatedAt
            existing.data = {"doc": payload.doc, "assets": payload.assets}
        else:
            session.add(
                PaperHistory(
                    id=row_id,
                    user_email=clean_email,
                    paper_id=payload.id[:80],
                    title=payload.title[:300],
                    page_count=payload.pageCount,
                    news_count=payload.newsCount,
                    updated_at=payload.updatedAt,
                    data={"doc": payload.doc, "assets": payload.assets},
                )
            )
        await session.commit()
    return {"ok": True}


@router.delete("/{paper_id}")
async def delete_history_entry(paper_id: str, email: str = Query(..., min_length=1)) -> dict[str, bool]:
    clean_email = email.strip().lower()
    row_id = f"{clean_email}::{paper_id}"
    async with Session() as session:
        await session.execute(delete(PaperHistory).where(PaperHistory.id == row_id))
        await session.commit()
    return {"ok": True}


@router.delete("")
async def clear_history(email: str = Query(..., min_length=1)) -> dict[str, bool]:
    clean_email = email.strip().lower()
    async with Session() as session:
        await session.execute(delete(PaperHistory).where(PaperHistory.user_email == clean_email))
        await session.commit()
    return {"ok": True}
