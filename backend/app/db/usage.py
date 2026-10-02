"""Records AI calls in the background so logging never slows a response down."""
import asyncio
import logging

from .database import Session
from .tables import Usage

log = logging.getLogger(__name__)
_pending: set[asyncio.Task] = set()


async def _write(row: Usage) -> None:
    try:
        async with Session() as session:
            session.add(row)
            await session.commit()
    except Exception:
        log.exception("Could not record usage")


def record(task: str, model: str, chars_in: int, chars_out: int, ms: float, ok: bool) -> None:
    row = Usage(task=task, model=model, chars_in=chars_in, chars_out=chars_out, ms=round(ms), ok=ok)
    job = asyncio.create_task(_write(row))
    _pending.add(job)
    job.add_done_callback(_pending.discard)
