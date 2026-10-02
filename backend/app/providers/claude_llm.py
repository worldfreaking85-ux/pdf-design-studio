"""Anthropic (Claude) — Messages API, streamed."""
from collections.abc import AsyncIterator
from typing import Any

from app.http import client

from .base import Effort, Msg, ProviderError, raise_for_status, sse_data

URL = "https://api.anthropic.com/v1/messages"
VERSION = "2023-06-01"


def _content(m: Msg) -> list[dict[str, Any]]:
    parts: list[dict[str, Any]] = [
        {"type": "image", "source": {"type": "base64", "media_type": i.mime, "data": i.data}} for i in m.images
    ]
    parts.append({"type": "text", "text": m.text})
    return parts


async def stream(
    key: str, model_id: str, system: str, messages: list[Msg], *, json_mode: bool = False, max_tokens: int = 2048,
    effort: Effort = "low",
) -> AsyncIterator[str]:
    if json_mode:
        system += "\n\nReply with one JSON object only — no other text."
    body = {
        "model": model_id,
        "max_tokens": max_tokens,
        "output_config": {"effort": effort},
        "system": system,
        "stream": True,
        "messages": [{"role": m.role, "content": _content(m)} for m in messages],
    }
    headers = {"x-api-key": key, "anthropic-version": VERSION}
    async with client().stream("POST", URL, json=body, headers=headers) as resp:
        await raise_for_status(resp, "Claude")
        async for event in sse_data(resp):
            kind = event.get("type")
            if kind == "content_block_delta" and (delta := event.get("delta") or {}).get("type") == "text_delta":
                yield delta.get("text", "")
            elif kind == "error":
                err = event.get("error") or {}
                raise ProviderError(f"Claude: {err.get('message', 'stream error')}", retryable=err.get("type") == "overloaded_error")
