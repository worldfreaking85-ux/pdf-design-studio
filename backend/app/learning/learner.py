"""
Keeps learning while the server runs: checks references/ and guide/ every
ND_LEARN_INTERVAL seconds, reads new or changed files, embeds the new examples
and retrains. A correction made in the app triggers a retrain right away.
"""
import asyncio
import logging
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import or_, select

from app.config import settings
from app.db.database import Session
from app.db.tables import Example, TrainRun

from . import clean, embed, export, ingest, train
from .paths import MODELS

log = logging.getLogger(__name__)

EMBED_KINDS = ("story", "news", "feedback", "guideline")
EMBED_ROUND = 256


async def rows() -> list[dict[str, Any]]:
    async with Session() as session:
        found = (await session.scalars(select(Example).order_by(Example.id))).all()
    return [{"id": r.id, "kind": r.kind, "category": r.category, "category_known": r.category_known, "path": r.path,
             "page": r.page, "text": r.text, "data": r.data or {}, "vector": r.vector, "vector_model": r.vector_model}
            for r in found]


async def embed_new() -> int:
    """Embeds examples that have no embedding from the current embedding model yet."""
    model = embed.name()
    done = 0
    while model:
        async with Session() as session:
            todo = (await session.scalars(
                select(Example)
                .where(Example.kind.in_(EMBED_KINDS), or_(Example.vector.is_(None), Example.vector_model != model))
                .limit(EMBED_ROUND)
            )).all()
            if not todo:
                break
            found = await embed.embed([r.text for r in todo])
            if not found or found[0] != model:
                break
            for r, v in zip(todo, found[1]):
                r.vector, r.vector_model = embed.to_blob(v), model
            await session.commit()
            done += len(todo)
    return done


async def remember_junk(lines: list[str]) -> int:
    """Saves website lines found in news as junk examples; the next training learns them. Returns how many were new."""
    keys = {clean.norm(line): line for line in lines if clean.norm(line)}
    if not keys:
        return 0
    async with Session() as session:
        known = {clean.norm(t) for t in (await session.scalars(select(Example.text).where(Example.kind == "junk"))).all()}
        new = [line for key, line in keys.items() if key not in known]
        session.add_all(Example(kind="junk", text=line[: clean.MAX_JUNK_CHARS]) for line in new)
        await session.commit()
    if new:
        learner.pending_feedback += 1
        learner.wake()
    return len(new)


async def train_now() -> dict[str, Any]:
    report = await asyncio.to_thread(train.train_all, await rows())
    async with Session() as session:
        session.add(TrainRun(data=report))
        await session.commit()
    return report


async def export_now() -> dict[str, Any]:
    return await asyncio.to_thread(export.export_all, await rows())


class Learner:
    def __init__(self) -> None:
        self.state = "idle"
        self.file = ""
        self.page = (0, 0)
        self.last_run: str | None = None
        self.last_sync: dict[str, Any] = {}
        self.last_error = ""
        self.pending_feedback = 0
        self._lock = asyncio.Lock()
        self._wake = asyncio.Event()

    @property
    def busy(self) -> bool:
        return self._lock.locked()

    def status(self) -> dict[str, Any]:
        return {
            "state": self.state, "file": self.file, "page": list(self.page), "last_run": self.last_run,
            "last_sync": self.last_sync, "last_error": self.last_error, "auto": settings.learn_auto,
        }

    def _progress(self, file: str, page: int, pages: int) -> None:
        self.state, self.file, self.page = "reading", file, (page, pages)

    async def run(self, *, retrain: bool = False) -> dict[str, Any] | None:
        """Learns changed files and retrains when anything is new. Returns the training report, if it trained."""
        async with self._lock:
            report = None
            try:
                self.state = "scanning"
                self.last_sync = await ingest.sync(self._progress)
                self.state, self.file = "embedding", ""
                await embed_new()
                changed = self.last_sync["learned"] or self.last_sync["forgotten"]
                if retrain or changed or self.pending_feedback or not MODELS.exists():
                    self.state = "training"
                    self.pending_feedback = 0
                    report = await train_now()
                self.last_error = ""
            except Exception as e:
                log.exception("Learning failed")
                self.last_error = str(e)
            finally:
                self.state, self.file, self.page = "idle", "", (0, 0)
                self.last_run = datetime.now(UTC).isoformat(timespec="seconds")
            return report

    def wake(self) -> None:
        self._wake.set()

    async def loop(self) -> None:
        while True:
            await self.run()
            try:
                await asyncio.wait_for(self._wake.wait(), settings.learn_interval)
            except TimeoutError:
                pass
            self._wake.clear()


learner = Learner()
