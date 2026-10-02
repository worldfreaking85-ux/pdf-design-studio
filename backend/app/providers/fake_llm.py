"""Canned answers for ND_FAKE_LLM=true — tests the whole app ↔ server path without any API key."""
import asyncio
from collections.abc import AsyncIterator

from .base import Effort, Msg


async def stream(
    key: str, model_id: str, system: str, messages: list[Msg], *, json_mode: bool = False, max_tokens: int = 0,
    effort: Effort = "low",
) -> AsyncIterator[str]:
    if json_mode:
        yield "{}"
        return
    last = messages[-1].text if messages else ""
    reply = f"(Test mode — no AI model connected yet.) You said: {last[:200]}"
    for word in reply.split(" "):
        await asyncio.sleep(0.01)
        yield word + " "
