"""NewsDesk AI server: the desktop app talks to this; this talks to the AI companies."""
import asyncio
import time
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import ORJSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app import imaging
from app.catalog import catalog
from app.config import settings
from app.db.database import Session, engine, init_db
from app.db.seed import seed
from app.http import close_client, open_client
from app.learning.learner import learner
from app.providers.base import ProviderError
from app.providers.router import NoModel
from app.routes import admin, auth, billing, chat, health, history, images, learning, models, plan, references, reporters, review
from app.vision import layout_yolo, paddle_ocr


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    await init_db()
    async with Session() as session:
        await seed(session)
    await catalog.reload()
    await open_client()
    await asyncio.to_thread(imaging.warm)
    await asyncio.to_thread(layout_yolo.warm)
    tasks = [asyncio.create_task(catalog.watch())]
    if settings.learn_auto:
        tasks.append(asyncio.create_task(learner.loop()))
    yield
    for task in tasks:
        task.cancel()
    await asyncio.to_thread(paddle_ocr.close)
    await close_client()
    await engine.dispose()


app = FastAPI(title="NewsDesk AI", version="0.1.0", lifespan=lifespan, default_response_class=ORJSONResponse)

for module in (health, models, chat, plan, review, references, images, learning, admin, auth, billing, history, reporters):
    prefix = "" if module is reporters else "/api"
    app.include_router(module.router, prefix=prefix)


class ServerTiming:
    """Adds `Server-Timing: app;dur=…` — how long the server took before answering (for speed checks)."""

    def __init__(self, inner: ASGIApp) -> None:
        self.inner = inner

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            return await self.inner(scope, receive, send)
        start = time.perf_counter()

        async def timed(message: Message) -> None:
            if message["type"] == "http.response.start":
                dur = f"app;dur={(time.perf_counter() - start) * 1000:.1f}".encode()
                message = {**message, "headers": [*message.get("headers", []), (b"server-timing", dur)]}
            await send(message)

        await self.inner(scope, receive, timed)


app.add_middleware(ServerTiming)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(NoModel)
async def no_model(_: Request, e: NoModel) -> ORJSONResponse:
    return ORJSONResponse({"detail": str(e)}, status_code=503)


@app.exception_handler(ProviderError)
async def provider_failed(_: Request, e: ProviderError) -> ORJSONResponse:
    return ORJSONResponse({"detail": str(e)}, status_code=502)
