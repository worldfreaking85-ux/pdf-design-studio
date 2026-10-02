import cv2
import numpy as np


def resize(rgb: np.ndarray, width: int, height: int) -> np.ndarray:
    h, w = rgb.shape[:2]
    if (w, h) == (width, height):
        return rgb
    shrinking = width < w
    return cv2.resize(rgb, (width, height), interpolation=cv2.INTER_AREA if shrinking else cv2.INTER_CUBIC)


def sharpen(rgb: np.ndarray, amount: float) -> np.ndarray:
    """Unsharp mask; amount 0 (none) to 1 (strong). Newsprint softens photos, so a little helps."""
    if amount <= 0:
        return rgb
    strength = 0.3 + 0.9 * min(amount, 1.0)
    blurred = cv2.GaussianBlur(rgb, (0, 0), 1.2)
    return cv2.addWeighted(rgb, 1 + strength, blurred, -strength, 0)
