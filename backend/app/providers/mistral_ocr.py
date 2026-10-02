"""Mistral OCR — text, blocks and image positions from a page image or PDF."""
from typing import Any

from app.http import client

from .base import Image, raise_for_status

URL = "https://api.mistral.ai/v1/ocr"
DEFAULT_MODEL = "mistral-ocr-latest"


async def ocr(key: str, model_id: str, doc: Image) -> dict[str, Any]:
    url = f"data:{doc.mime};base64,{doc.data}"
    document = (
        {"type": "document_url", "document_url": url}
        if doc.mime == "application/pdf"
        else {"type": "image_url", "image_url": url}
    )
    body = {"model": model_id or DEFAULT_MODEL, "document": document, "include_image_base64": False}
    resp = await client().post(URL, json=body, headers={"Authorization": f"Bearer {key}"})
    await raise_for_status(resp, "Mistral OCR")
    return resp.json()
