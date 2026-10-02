"""
Chooses which model answers. "Auto" uses the best model for the task; a chosen
model is tried first. If a model fails before its first word (rate limit,
outage), the next ready model takes over, so the user still gets an answer.
"""
from collections.abc import AsyncIterator
from dataclasses import dataclass
from typing import Literal

import httpx

from app.catalog import ModelEntry, catalog
from app.config import settings

from . import claude_llm, fake_llm, gemini_llm, openai_llm
from .base import Effort, Msg, ProviderError, StreamFn

Task = Literal["chat", "plan", "review", "bulk"]

EFFORT: dict[Task, Effort] = {"chat": "low", "bulk": "low", "plan": "high", "review": "high"}

AUTO_ORDER: dict[Task, list[str]] = {
    "chat": ["claude-sonnet", "gemini-pro", "gemini-flash", "gpt", "gpt-mini", "claude-opus"],
    "plan": ["claude-sonnet", "claude-opus", "gemini-pro", "gemini-flash", "gpt", "gpt-mini"],
    "review": ["claude-sonnet", "gemini-pro", "claude-opus", "gpt", "gemini-flash", "gpt-mini"],
    "bulk": ["gemini-flash", "gpt-mini", "gemini-pro", "gpt", "claude-sonnet", "claude-opus"],
}

STREAMERS: dict[str, StreamFn] = {
    "openai": openai_llm.stream,
    "anthropic": claude_llm.stream,
    "gemini": gemini_llm.stream,
}


class NoModel(Exception):
    pass


@dataclass(slots=True)
class Run:
    """Filled in while streaming: the model that actually answered."""

    model: ModelEntry | None = None


def candidates(model_key: str, task: Task, vision: bool = False) -> list[ModelEntry]:
    order = AUTO_ORDER[task]
    keys = order if model_key == "auto" else [model_key, *(k for k in order if k != model_key)]
    ready = [
        m for k in keys
        if (m := catalog.models.get(k)) and m.provider in STREAMERS and catalog.ready(m) and (m.vision or not vision)
    ]
    if not ready:
        raise NoModel("No AI model is connected yet — add an API key and model version in the admin settings")
    return ready


async def stream(
    task: Task,
    model_key: str,
    system: str,
    messages: list[Msg],
    *,
    json_mode: bool = False,
    max_tokens: int = 2048,
    run: Run | None = None,
) -> AsyncIterator[str]:
    vision = any(m.images for m in messages)
    failures: list[str] = []
    for m in candidates(model_key, task, vision):
        fn = fake_llm.stream if settings.fake_llm else STREAMERS[m.provider]
        started = False
        try:
            async for text in fn(catalog.keys.get(m.provider, ""), m.model_id, system, messages,
                                 json_mode=json_mode, max_tokens=max_tokens, effort=EFFORT[task]):
                if not started:
                    started = True
                    if run:
                        run.model = m
                yield text
            return
        except (ProviderError, httpx.TransportError) as e:
            if started or (isinstance(e, ProviderError) and not e.retryable):
                raise
            failures.append(f"{m.label}: {e}")
    raise ProviderError("All models failed — " + "; ".join(failures), retryable=False)


async def complete(
    task: Task, model_key: str, system: str, messages: list[Msg], *, json_mode: bool = False, max_tokens: int = 2048
) -> tuple[str, ModelEntry | None]:
    run = Run()
    parts = [t async for t in stream(task, model_key, system, messages, json_mode=json_mode, max_tokens=max_tokens, run=run)]
    return "".join(parts), run.model
