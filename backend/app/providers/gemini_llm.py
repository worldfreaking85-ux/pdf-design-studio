"""Google Gemini — generateContent API, streamed."""
from collections.abc import AsyncIterator
from typing import Any

from app.http import client

from .base import Effort, Msg, raise_for_status, sse_data

URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:streamGenerateContent?alt=sse"


def _parts(m: Msg) -> list[dict[str, Any]]:
    parts: list[dict[str, Any]] = [{"inline_data": {"mime_type": i.mime, "data": i.data}} for i in m.images]
    parts.append({"text": m.text})
    return parts


async def stream(
    key: str, model_id: str, system: str, messages: list[Msg], *, json_mode: bool = False, max_tokens: int = 2048,
    effort: Effort = "low",
) -> AsyncIterator[str]:
    config: dict[str, Any] = {"maxOutputTokens": max_tokens, "thinkingConfig": {"thinkingLevel": effort}}
    if json_mode:
        config["responseMimeType"] = "application/json"
    body = {
        "systemInstruction": {"parts": [{"text": system}]},
        "contents": [{"role": "model" if m.role == "assistant" else "user", "parts": _parts(m)} for m in messages],
        "generationConfig": config,
    }
    async with client().stream("POST", URL.format(model=model_id), json=body, headers={"x-goog-api-key": key}) as resp:
        await raise_for_status(resp, "Gemini")
        async for event in sse_data(resp):
            for cand in event.get("candidates") or []:
                for part in (cand.get("content") or {}).get("parts") or []:
                    if part.get("text") and not part.get("thought"):
                        yield part["text"]
