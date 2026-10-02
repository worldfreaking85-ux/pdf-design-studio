import io

from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = 120_000_000

EXIF_ORIENTATION = 0x0112
ROTATED = {5, 6, 7, 8}


def open_image(data: bytes, need: tuple[int, int] | None = None) -> tuple[Image.Image, tuple[int, int]]:
    """
    Decoded upright RGB image and its original (upright) size. For JPEGs, `need`
    lets the decoder skip detail that would be thrown away anyway (several times
    faster on big photos).
    """
    image = Image.open(io.BytesIO(data))
    rotated = image.getexif().get(EXIF_ORIENTATION, 1) in ROTATED
    original = image.size[::-1] if rotated else image.size
    if need and image.format == "JPEG":
        image.draft("RGB", need[::-1] if rotated else need)
    return ImageOps.exif_transpose(image).convert("RGB"), original
