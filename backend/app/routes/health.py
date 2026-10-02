from fastapi import APIRouter

from app.config import settings
from app.vision import layout_yolo

router = APIRouter()


@router.get("/health")
async def health() -> dict:
    return {"ok": True, "fake_llm": settings.fake_llm, "layout_detection": layout_yolo.available()}
