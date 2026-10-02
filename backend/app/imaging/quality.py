"""Warns about photos that will look bad in print."""
from typing import Any

import cv2
import numpy as np

BLUR_LIMIT = 60.0      # Laplacian variance below this looks soft
PRINT_DPI = 200        # newsprint needs about 200 pixels per inch


def check(gray: np.ndarray, source_width_px: int, print_width_mm: float | None) -> dict[str, Any]:
    """`gray` is a small grayscale copy of the photo (or of the cropped part)."""
    blur = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    warnings: list[str] = []
    if blur < BLUR_LIMIT:
        warnings.append("Photo looks blurry")
    dpi = None
    if print_width_mm:
        dpi = round(source_width_px / (print_width_mm / 25.4))
        if dpi < PRINT_DPI:
            warnings.append(f"Low resolution for print: {dpi} dpi (needs {PRINT_DPI}+)")
    return {"sharpness": round(blur, 1), "dpi": dpi, "ok": not warnings, "warnings": warnings}
