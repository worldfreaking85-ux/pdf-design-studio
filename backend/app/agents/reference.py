"""
Learns a layout style from a reference newspaper page. OCR, layout detection
and the vision model run at the same time; whichever are connected contribute.
Text: Mistral OCR if connected, else PaddleOCR (free, local). Blocks: DocLayout-YOLO
if installed, else PaddleOCR — one PaddleOCR run serves both.
"""
import asyncio
import base64
from typing import Any

from app.catalog import catalog
from app.config import settings
from app.db.database import Session
from app.db.tables import StyleTemplate
from app.prompts.reference import REFERENCE_SYSTEM
from app.providers import mistral_ocr
from app.providers import router as llm
from app.providers.base import Image, Msg, parse_json
from app.vision import layout_yolo, paddle_ocr


def _mistral_ready() -> bool:
    m = catalog.models.get("mistral-ocr")
    return bool(m and m.enabled and "mistral" in catalog.keys and not settings.fake_llm)


async def _ocr(doc: Image, paddle: "asyncio.Future[dict[str, Any]] | None") -> dict[str, Any]:
    if _mistral_ready():
        m = catalog.models["mistral-ocr"]
        result = await mistral_ocr.ocr(catalog.keys["mistral"], m.model_id, doc)
        pages = [{"markdown": p.get("markdown", ""), "images": p.get("images", [])} for p in result.get("pages", [])]
        return {"engine": "mistral", "pages": pages}
    if paddle is None:
        raise LookupError("No OCR connected — install PaddleOCR (ocr_worker/requirements.txt) or add a Mistral key")
    return {"engine": "paddleocr", "pages": [{"markdown": (await paddle)["markdown"]}]}


async def _blocks(data: bytes, paddle: "asyncio.Future[dict[str, Any]] | None") -> list[dict[str, Any]]:
    if layout_yolo.available() or paddle is None:
        return await layout_yolo.detect(data)
    return (await paddle)["blocks"]


async def _vision(doc: Image, model: str, task: llm.Task) -> dict[str, Any]:
    text, _ = await llm.complete(task, model, REFERENCE_SYSTEM, [Msg("user", "Describe this page's layout.", [doc])],
                                 json_mode=True, max_tokens=8000)
    return parse_json(text)


async def read_page(
    data: bytes, mime: str, model: str = "auto", *, task: llm.Task = "review", vision: bool = True
) -> dict[str, Any]:
    """{"text", "blocks", "style", "skipped": {part: reason}} — every part that could be read."""
    doc = Image(mime, base64.b64encode(data).decode())
    needs_paddle = not _mistral_ready() or not layout_yolo.available()
    paddle = asyncio.ensure_future(paddle_ocr.parse(data, mime)) if needs_paddle and paddle_ocr.available() else None
    jobs = {"text": _ocr(doc, paddle), "blocks": _blocks(data, paddle)}
    if vision:
        jobs["style"] = _vision(doc, model, task)
    results = await asyncio.gather(*jobs.values(), return_exceptions=True)
    page: dict[str, Any] = {"skipped": {}}
    for part, result in zip(jobs, results):
        if isinstance(result, BaseException):
            page["skipped"][part] = str(result)
        else:
            page[part] = result
    return page


async def analyze_reference(data: bytes, mime: str, name: str, model: str) -> dict[str, Any]:
    template: dict[str, Any] = {"name": name, **await read_page(data, mime, model)}
    async with Session() as session:
        row = StyleTemplate(name=name, data=template)
        session.add(row)
        await session.commit()
        template["id"] = row.id
    return template
