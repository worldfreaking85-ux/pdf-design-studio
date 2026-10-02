"""
Design Assistant chat, streamed as newline-delimited JSON so the first words
appear as soon as the model writes them:
  {"t": "text"} … then {"done": true, "model": "Claude Sonnet", "ms": 812}  or  {"error": "…"}
"""
import time
from collections.abc import AsyncIterator

import httpx
import orjson
from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from app.db import usage
from app.prompts.chat import CHAT_SYSTEM, with_context
from app.providers import router as llm
from app.providers.base import Msg, ProviderError
from app.schemas import ChatRequest

router = APIRouter()


@router.post("/chat")
async def chat(req: ChatRequest) -> StreamingResponse:
    llm.candidates(req.model, "chat")  # no model connected → 503 before streaming starts
    system = with_context(CHAT_SYSTEM[req.mode], req.context)
    messages = [Msg(t.role, t.content) for t in req.messages]
    chars_in = len(system) + sum(len(t.content) for t in req.messages)

    async def body() -> AsyncIterator[bytes]:
        run = llm.Run()
        start = time.perf_counter()
        chars_out = 0
        ok = False
        try:
            async for text in llm.stream("chat", req.model, system, messages, run=run):
                chars_out += len(text)
                yield orjson.dumps({"t": text}) + b"\n"
            ok = True
            ms = round((time.perf_counter() - start) * 1000)
            yield orjson.dumps({"done": True, "model": run.model.label if run.model else "", "ms": ms}) + b"\n"
        except (ProviderError, llm.NoModel, httpx.HTTPError) as e:
            yield orjson.dumps({"error": str(e)}) + b"\n"
        finally:
            usage.record("chat", run.model.key if run.model else req.model, chars_in, chars_out,
                         (time.perf_counter() - start) * 1000, ok)

    return StreamingResponse(body(), media_type="application/x-ndjson", headers={"Cache-Control": "no-cache"})
