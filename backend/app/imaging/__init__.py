"""Photo preparation for the page: crop to the frame, resize, sharpen, check print quality."""
import io
from typing import Any

import numpy as np
from PIL import Image

from .crop import crop_box, find_faces, focus_point, small_gray
from .enhance import resize, sharpen
from .load import open_image
from .quality import check

JPEG_QUALITY = 90


def fit(data: bytes, width: int, height: int, amount: float = 0.5, print_width_mm: float | None = None) -> tuple[bytes, dict[str, Any]]:
    """Returns a JPEG exactly `width`×`height` px, cropped around faces / detail, plus quality info."""
    image, original = open_image(data, (width, height))
    rgb = np.asarray(image)
    gray = small_gray(rgb)
    focus = focus_point(gray)
    left, top, right, bottom = crop_box(image.width, image.height, width / height, focus)
    s = gray.shape[1] / image.width
    y0, x0 = int(top * s), int(left * s)
    gray_crop = gray[y0 : max(y0 + 1, round(bottom * s)), x0 : max(x0 + 1, round(right * s))]
    info = check(gray_crop, round((right - left) * original[0] / image.width), print_width_mm)
    out = sharpen(resize(rgb[top:bottom, left:right], width, height), amount)
    buf = io.BytesIO()
    Image.fromarray(out).save(buf, "JPEG", quality=JPEG_QUALITY)
    info["focus"] = [round(focus[0], 3), round(focus[1], 3)]
    return buf.getvalue(), info


def check_quality(data: bytes, print_width_mm: float | None = None) -> dict[str, Any]:
    image, original = open_image(data, (1024, 1024))
    return check(small_gray(np.asarray(image)), original[0], print_width_mm)


def analyze(data: bytes) -> dict[str, Any]:
    """What the page designer needs before placing a photo: faces, the point to keep in view, sharpness."""
    image, original = open_image(data, (1024, 1024))
    gray = small_gray(np.asarray(image))
    faces = find_faces(gray)
    focus = focus_point(gray, faces)
    info = check(gray, original[0], None)
    info["faces"] = [[round(v, 3) for v in f] for f in faces]
    info["focus"] = [round(focus[0], 3), round(focus[1], 3)]
    info["size"] = list(original)
    return info


def warm() -> None:
    """First OpenCV detection call is slow (one-time setup); do it at server start, not on a user's photo."""
    buf = io.BytesIO()
    Image.new("RGB", (64, 48), (128, 128, 128)).save(buf, "JPEG")
    fit(buf.getvalue(), 32, 32)
