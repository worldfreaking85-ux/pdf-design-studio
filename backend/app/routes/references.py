from fastapi import APIRouter, Form, HTTPException, UploadFile
from sqlalchemy import select

from app.agents.reference import analyze_reference
from app.db.database import Session
from app.db.tables import StyleTemplate

router = APIRouter()

IMAGE_TYPES = {"image/png", "image/jpeg", "image/webp"}
MAX_BYTES = 30 * 1024 * 1024


@router.post("/references")
async def add_reference(file: UploadFile, model: str = Form("auto")) -> dict:
    """Reference newspaper page (image) → learned style template, saved in the database."""
    if file.content_type not in IMAGE_TYPES:
        raise HTTPException(415, "Send a PNG, JPEG or WebP image of the page")
    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Image is larger than 30 MB")
    return await analyze_reference(data, file.content_type, file.filename or "reference", model)


@router.get("/references")
async def list_references() -> list[dict]:
    async with Session() as session:
        rows = (await session.scalars(select(StyleTemplate).order_by(StyleTemplate.id.desc()))).all()
    return [{"id": r.id, "name": r.name, "created_at": r.created_at.isoformat(), "data": r.data} for r in rows]
