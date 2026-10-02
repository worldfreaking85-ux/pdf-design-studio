import base64
import binascii

import orjson
from fastapi import APIRouter, Form, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app import imaging

router = APIRouter()

MAX_BYTES = 40 * 1024 * 1024
MAX_SIDE = 8000


async def _read(file: UploadFile) -> bytes:
    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Image is larger than 40 MB")
    return data


@router.post("/images/fit")
async def fit(
    file: UploadFile,
    width: int = Form(gt=0, le=MAX_SIDE),
    height: int = Form(gt=0, le=MAX_SIDE),
    sharpen: float = Form(0.5, ge=0, le=1),
    print_width_mm: float | None = Form(None, gt=0),
) -> Response:
    """Photo → JPEG cropped to the frame (faces kept in view), resized and sharpened. Quality info in X-Image-Info."""
    data = await _read(file)
    try:
        out, info = await run_in_threadpool(imaging.fit, data, width, height, sharpen, print_width_mm)
    except OSError as e:
        raise HTTPException(415, f"Not a readable image: {e}") from e
    return Response(out, media_type="image/jpeg", headers={"X-Image-Info": orjson.dumps(info).decode()})


class AnalyzeRequest(BaseModel):
    # Base64 of the photo file (no "data:" prefix).
    data: str = Field(min_length=1, max_length=MAX_BYTES * 4 // 3 + 4)


@router.post("/images/analyze")
async def analyze(req: AnalyzeRequest) -> dict:
    """Faces (as fractions), the point to keep in view and sharpness, for the page designer's crop."""
    try:
        data = base64.b64decode(req.data, validate=True)
    except binascii.Error as e:
        raise HTTPException(400, "Photo data is not base64") from e
    try:
        return await run_in_threadpool(imaging.analyze, data)
    except OSError as e:
        raise HTTPException(415, f"Not a readable image: {e}") from e


@router.post("/images/quality")
async def quality(file: UploadFile, print_width_mm: float | None = Form(None, gt=0)) -> dict:
    data = await _read(file)
    try:
        return await run_in_threadpool(imaging.check_quality, data, print_width_mm)
    except OSError as e:
        raise HTTPException(415, f"Not a readable image: {e}") from e
