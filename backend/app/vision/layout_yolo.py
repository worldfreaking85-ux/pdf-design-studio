"""
DocLayout-YOLO: finds titles, text, figures, tables and captions on a page image.
Optional: `pip install doclayout-yolo` and point ND_LAYOUT_WEIGHTS at a .pt weights
file. The pretrained labels are generic documents; newspaper-specific labels
(headline, advertisement, box) need fine-tuning on labelled newspaper pages.
"""
import asyncio
import importlib.util
import threading
from typing import Any

import numpy as np

from app.config import settings
from app.imaging.load import open_image

IMAGE_SIZE = 1024
MIN_CONFIDENCE = 0.25

_model: Any = None
_lock = threading.Lock()


def available() -> bool:
    return bool(settings.layout_weights) and importlib.util.find_spec("doclayout_yolo") is not None


def _load() -> Any:
    global _model
    with _lock:
        if _model is None:
            from doclayout_yolo import YOLOv10

            _model = YOLOv10(settings.layout_weights)
    return _model


def warm() -> None:
    """Loads the model at server start so the first page doesn't wait for it."""
    if available():
        _load()


def _detect(data: bytes) -> list[dict[str, Any]]:
    image, _ = open_image(data, (IMAGE_SIZE, IMAGE_SIZE))
    result = _load().predict(np.asarray(image)[:, :, ::-1], imgsz=IMAGE_SIZE, conf=MIN_CONFIDENCE, verbose=False)[0]
    scale_x, scale_y = 1 / image.width, 1 / image.height
    return [
        {
            "label": result.names[int(cls)],
            "box": [round(x0 * scale_x, 4), round(y0 * scale_y, 4), round(x1 * scale_x, 4), round(y1 * scale_y, 4)],
            "score": round(float(score), 3),
        }
        for (x0, y0, x1, y1), cls, score in zip(
            result.boxes.xyxy.tolist(), result.boxes.cls.tolist(), result.boxes.conf.tolist()
        )
    ]


async def detect(data: bytes) -> list[dict[str, Any]]:
    """Blocks with boxes as fractions (0-1) of the page size."""
    if not available():
        raise LookupError("Layout detection is not installed (see app/vision/layout_yolo.py)")
    return await asyncio.to_thread(_detect, data)
