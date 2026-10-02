"""OpenAI (GPT) — Chat Completions API, streamed."""
from collections.abc import AsyncIterator
from typing import Any

from app.http import client

from .base import Effort, Msg, raise_for_status, sse_data

URL = "https://api.openai.com/v1/chat/completions"


def _content(m: Msg) -> Any:
    if not m.images:
        return m.text
    images = [{"type": "image_url", "image_url": {"url": f"data:{i.mime};base64,{i.data}"}} for i in m.images]
    return [{"type": "text", "text": m.text}, *images]


async def stream(
    key: str, model_id: str, system: str, messages: list[Msg], *, json_mode: bool = False, max_tokens: int = 2048,
    effort: Effort = "low",
) -> AsyncIterator[str]:
    body: dict[str, Any] = {
        "model": model_id,
        "stream": True,
        "max_completion_tokens": max_tokens,
        "reasoning_effort": effort,
        "messages": [{"role": "system", "content": system}, *({"role": m.role, "content": _content(m)} for m in messages)],
    }
    if json_mode:
        body["response_format"] = {"type": "json_object"}
    async with client().stream("POST", URL, json=body, headers={"Authorization": f"Bearer {key}"}) as resp:
        await raise_for_status(resp, "OpenAI")
        async for event in sse_data(resp):
            choices = event.get("choices") or []
            if choices and (text := (choices[0].get("delta") or {}).get("content")):
                yield text
