"""
Default model catalog: Auto + 6 models in the picker, and the hidden OCR model.
Model names are set with `python -m app.manage set-model …` (or PATCH /api/admin/models/{key}).
"""
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .tables import AiModel

DEFAULT_MODELS: list[dict] = [
    {"key": "auto", "label": "Auto", "provider": "auto", "hint": "Picks the best model for each task", "sort": 0},
    {"key": "gemini-pro", "label": "Gemini Pro", "provider": "gemini", "vision": True,
     "hint": "Best Telugu, page review, long news batches", "sort": 1},
    {"key": "claude-sonnet", "label": "Claude Sonnet", "provider": "anthropic", "vision": True,
     "hint": "Editorial planning and story relationships", "sort": 2},
    {"key": "gpt", "label": "GPT", "provider": "openai", "vision": True,
     "hint": "Headlines, summaries, strong all-rounder", "sort": 3},
    {"key": "claude-opus", "label": "Claude Opus", "provider": "anthropic", "vision": True,
     "hint": "Highest quality full-page planning (slower, costs more)", "sort": 4},
    {"key": "gemini-flash", "label": "Gemini Flash", "provider": "gemini", "vision": True,
     "hint": "Fastest and cheapest, bulk categorising", "sort": 5},
    {"key": "gpt-mini", "label": "GPT Mini", "provider": "openai", "vision": True,
     "hint": "Fast, low-cost GPT for quick tasks", "sort": 6},
    {"key": "mistral-ocr", "label": "Mistral OCR", "provider": "mistral", "in_picker": False,
     "hint": "Reads text and blocks from reference pages", "sort": 10},
]


async def seed(session: AsyncSession) -> None:
    """Adds missing default models; never overwrites changes made through the admin routes."""
    existing = set((await session.scalars(select(AiModel.key))).all())
    session.add_all(AiModel(**m) for m in DEFAULT_MODELS if m["key"] not in existing)
    await session.commit()
