"""Finds what to keep in view (faces, else the most detailed area) and the crop box for a frame's shape."""
import cv2
import numpy as np

DETECT_SIDE = 400
_faces = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")


def small_gray(rgb: np.ndarray) -> np.ndarray:
    """Small grayscale copy for detection and quality checks (fast to analyse)."""
    h, w = rgb.shape[:2]
    f = DETECT_SIDE / max(h, w)
    if f < 1:
        rgb = cv2.resize(rgb, (max(1, round(w * f)), max(1, round(h * f))), interpolation=cv2.INTER_AREA)
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)


def find_faces(gray: np.ndarray) -> list[tuple[float, float, float, float]]:
    """Faces as (left, top, right, bottom) fractions of the width and height."""
    h, w = gray.shape
    found = _faces.detectMultiScale(gray, scaleFactor=1.15, minNeighbors=5, minSize=(16, 16))
    return [(x / w, y / h, (x + fw) / w, (y + fh) / h) for x, y, fw, fh in found]


def focus_point(gray: np.ndarray, faces: list[tuple[float, float, float, float]] | None = None) -> tuple[float, float]:
    """Point to keep in view, as fractions of the width and height."""
    h, w = gray.shape
    faces = find_faces(gray) if faces is None else faces
    if faces:
        x0 = min(f[0] for f in faces)
        y0 = min(f[1] for f in faces)
        x1 = max(f[2] for f in faces)
        y1 = max(f[3] for f in faces)
        # Slightly above the faces' centre leaves headroom, as photo editors crop.
        return (x0 + x1) / 2, y0 + (y1 - y0) * 0.4
    ys, xs = np.nonzero(cv2.Canny(gray, 80, 160))
    if len(xs) < 50:
        return 0.5, 0.5
    return float(np.median(xs)) / w, float(np.median(ys)) / h


def crop_box(width: int, height: int, aspect: float, focus: tuple[float, float]) -> tuple[int, int, int, int]:
    """Largest (left, top, right, bottom) box of `aspect` centred on `focus` as far as the edges allow."""
    if width / height > aspect:
        cw, ch = round(height * aspect), height
    else:
        cw, ch = width, round(width / aspect)
    left = min(max(round(focus[0] * width - cw / 2), 0), width - cw)
    top = min(max(round(focus[1] * height - ch / 2), 0), height - ch)
    return left, top, left + cw, top + ch
