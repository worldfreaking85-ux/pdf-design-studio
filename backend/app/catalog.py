"""
Models and API keys from the database, kept in memory so no request waits for it.
Reloaded at startup, after admin changes, and every few seconds — so keys added
with `python -m app.manage` (or by another server sharing the database) apply
without a restart.
"""
import asyncio
import logging
from dataclasses import dataclass

from sqlalchemy import select

from app.config import settings
from app.db.crypto import decrypt
from app.db.database import Session
from app.db.tables import AiModel, ApiKey

log = logging.getLogger(__name__)

RELOAD_SECONDS = 5


@dataclass(frozen=True, slots=True)
class ModelEntry:
    key: str
    label: str
    hint: str
    provider: str
    model_id: str
    vision: bool
    in_picker: bool
    enabled: bool
    sort: int


class Catalog:
    def __init__(self) -> None:
        self.models: dict[str, ModelEntry] = {}
        self.keys: dict[str, str] = {}

    async def reload(self) -> None:
        async with Session() as session:
            rows = (await session.scalars(select(AiModel).order_by(AiModel.sort))).all()
            key_rows = (await session.scalars(select(ApiKey))).all()
        self.models = {
            r.key: ModelEntry(r.key, r.label, r.hint, r.provider, r.model_id, r.vision, r.in_picker, r.enabled, r.sort)
            for r in rows
        }
        keys: dict[str, str] = {}
        for k in key_rows:
            try:
                keys[k.provider] = decrypt(k.secret)
            except Exception:
                log.warning("API key for %s cannot be decrypted (was ND_SECRET_KEY changed?)", k.provider)
        self.keys = keys

    async def watch(self) -> None:
        while True:
            await asyncio.sleep(RELOAD_SECONDS)
            try:
                await self.reload()
            except Exception:
                log.exception("Could not reload models and keys")

    def ready(self, m: ModelEntry) -> bool:
        if not m.enabled:
            return False
        if m.provider == "auto":
            return any(self.ready(x) for x in self.models.values() if x.in_picker and x.provider != "auto")
        if settings.fake_llm:
            return True
        return bool(m.model_id) and m.provider in self.keys

    def picker(self) -> list[dict]:
        return [
            {"key": m.key, "label": m.label, "hint": m.hint, "vision": m.vision, "available": self.ready(m)}
            for m in self.models.values()
            if m.in_picker and m.enabled
        ]


catalog = Catalog()
