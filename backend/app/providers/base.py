"""Shared pieces for the AI company adapters."""
import re
from collections.abc import AsyncIterator
from dataclasses import dataclass, field
from typing import Any, Literal, Protocol

import httpx
import orjson


@dataclass(frozen=True, slots=True)
class Image:
    mime: str
    data: str  # base64


@dataclass(frozen=True, slots=True)
class Msg:
    role: Literal["user", "assistant"]
    text: str
    images: list[Image] = field(default_factory=list)


Effort = Literal["low", "high"]
"""How long the model thinks before answering — low = fast replies, high = careful page planning."""


class ProviderError(Exception):
    def __init__(self, message: str, retryable: bool = True) -> None:
        super().__init__(message)
        self.retryable = retryable


class StreamFn(Protocol):
    def __call__(
        self, key: str, model_id: str, system: str, messages: list[Msg], *, json_mode: bool, max_tokens: int,
        effort: Effort,
    ) -> AsyncIterator[str]: ...


async def raise_for_status(resp: httpx.Response, provider: str) -> None:
    if resp.status_code < 400:
        return
    body = (await resp.aread()).decode(errors="ignore")[:300]
    # Rate limits, outages and account problems (no credit, bad or blocked key) let the next model answer.
    account = resp.status_code in (401, 402, 403) or any(w in body.lower() for w in ("credit", "billing", "quota"))
    retryable = resp.status_code == 429 or resp.status_code >= 500 or account
    raise ProviderError(f"{provider} {resp.status_code}: {body}", retryable=retryable)


async def sse_data(resp: httpx.Response) -> AsyncIterator[Any]:
    """Parsed JSON of each `data:` line of a server-sent-events stream."""
    async for line in resp.aiter_lines():
        if not line.startswith("data:"):
            continue
        data = line[5:].strip()
        if data and data != "[DONE]":
            yield orjson.loads(data)


_FENCE = re.compile(r"^```(?:json)?\s*|\s*```$", re.MULTILINE)


def parse_json(text: str) -> dict[str, Any]:
    """The JSON object in a model reply (tolerates ``` fences and text around it); {} if there is none."""
    text = _FENCE.sub("", text.strip())
    start, end = text.find("{"), text.rfind("}")
    if start < 0 or end <= start:
        return {}
    try:
        value = orjson.loads(text[start : end + 1])
    except orjson.JSONDecodeError:
        return {}
    return value if isinstance(value, dict) else {}
