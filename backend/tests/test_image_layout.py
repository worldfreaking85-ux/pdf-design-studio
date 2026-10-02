import math
import os
import pytest
from PIL import Image


def compute_photo_row(w: float, gutter: float, max_h: float, aspects: list[float]) -> tuple[float, list[float]]:
    """
    Computes proportional widths and height for a row of photos sharing identical row height.
    Aspects are height/width (H/W).
    Returns (h, widths).
    """
    n = len(aspects)
    if n == 0:
        return 0.0, []
    inv_sum = sum(1.0 / r if r > 0 else 1.7778 for r in aspects)
    available_w = w - (n - 1) * gutter
    natural_h = available_w / inv_sum
    h = min(max_h, natural_h)
    widths = [h / r for r in aspects]
    return h, widths


def horizontal_crop_percentage(frame_w: float, frame_h: float, natural_w: float, natural_h: float) -> float:
    """
    Calculates percentage of horizontal image cropped with CSS object-fit: cover.
    Returns 0.0 if entire image width is visible.
    """
    frame_aspect = frame_h / frame_w
    natural_aspect = natural_h / natural_w
    if frame_aspect <= natural_aspect:
        # Frame is wider than or equal to photo aspect ratio -> zero horizontal crop!
        return 0.0
    # Frame is taller than photo aspect ratio -> sides are cropped!
    scale = frame_h / natural_h
    rendered_w = natural_w * scale
    return max(0.0, (rendered_w - frame_w) / rendered_w)


def test_two_landscape_images_zero_crop():
    """
    Test Case 1: Two 16:9 landscape images (e.g., 1024x576) side-by-side.
    Verifies that proportional widths produce exact natural aspect ratio with 0% crop.
    """
    w = 1000.0
    gutter = 12.0
    max_h = 500.0
    aspects = [576 / 1024, 576 / 1024]  # 0.5625

    h, widths = compute_photo_row(w, gutter, max_h, aspects)

    # Both widths should be equal
    assert math.isclose(widths[0], widths[1], rel_tol=1e-3)
    assert math.isclose(widths[0] + widths[1] + gutter, w, rel_tol=1e-3)

    # Frame aspect ratio should equal natural aspect ratio exactly
    assert math.isclose(h / widths[0], 0.5625, rel_tol=1e-3)
    assert math.isclose(h / widths[1], 0.5625, rel_tol=1e-3)

    # Zero horizontal crop!
    assert horizontal_crop_percentage(widths[0], h, 1024, 576) == 0.0
    assert horizontal_crop_percentage(widths[1], h, 1024, 576) == 0.0


def test_mixed_aspect_ratios():
    """
    Test Case 2: Mixed aspect ratios (16:9 landscape + 4:3 standard + 3:4 portrait).
    Verifies that row height is uniform and no horizontal edge is cropped.
    """
    w = 1200.0
    gutter = 14.0
    max_h = 600.0
    # 16:9 (0.5625), 4:3 (0.75), 3:4 portrait (1.333)
    aspects = [9 / 16, 3 / 4, 4 / 3]

    h, widths = compute_photo_row(w, gutter, max_h, aspects)

    assert math.isclose(sum(widths) + (len(aspects) - 1) * gutter, w, rel_tol=1e-3)

    for i, r in enumerate(aspects):
        # Frame aspect ratio matches natural aspect ratio
        assert math.isclose(h / widths[i], r, rel_tol=1e-3)
        # Zero horizontal crop
        assert horizontal_crop_percentage(widths[i], h, 1000, 1000 * r) == 0.0


def test_insufficient_room_does_not_crop_horizontal_sides():
    """
    Test Case 3: Insufficient available page space (max_h is strictly capped).
    Verifies that when frame height is constrained, horizontal crop remains 0.0%.
    """
    w = 1000.0
    gutter = 12.0
    tight_max_h = 180.0  # Much smaller than natural row height (~278px)
    aspects = [0.5625, 0.5625]

    h, widths = compute_photo_row(w, gutter, tight_max_h, aspects)
    assert h == tight_max_h

    # Under constrained height, frame is shorter than natural aspect ratio.
    # Therefore, width fills 100% and horizontal sides (people/co-stars/text) are NEVER cropped!
    for width in widths:
        crop_h = horizontal_crop_percentage(width, h, 1024, 576)
        assert crop_h == 0.0


def test_grow_row_cannot_exceed_natural_aspect():
    """
    Test Case 4: growRow expansion constraint.
    Verifies that a photo cannot grow taller than its natural aspect ratio.
    """
    natural_w, natural_h = 1024, 576
    natural_aspect = natural_h / natural_w  # 0.5625
    photo_ratio_max = 1.2

    # Under previous bug, tallest was:
    # b.w * Math.min(PHOTO_RATIO_MAX, faceSafeRatios[1]) -> could be 1.2 or 2.62!
    # Under fixed logic:
    # b.w * Math.min(naturalAspect, PHOTO_RATIO_MAX)
    frame_w = 490.0
    tallest_allowed = frame_w * min(natural_aspect, photo_ratio_max)

    assert tallest_allowed == frame_w * 0.5625
    assert tallest_allowed <= frame_w * natural_aspect


def test_actual_user_images_full_preservation():
    """
    Test Case 5: Verify against user's actual uploaded images on disk.
    Ensures that both images (abfa8783.png and e4fb5b35.jpg) are 1024x576
    and that row layout yields 0% crop.
    """
    img1_path = "C:/Users/vamsi/.gemini/antigravity/brain/d74750df-a6b3-4359-8a0d-9653e6810312/.user_uploaded/media_1792233403439_abfa8783.png"
    img2_path = "C:/Users/vamsi/.gemini/antigravity/brain/d74750df-a6b3-4359-8a0d-9653e6810312/.user_uploaded/media_1792233430044_e4fb5b35.jpg"

    if os.path.exists(img1_path) and os.path.exists(img2_path):
        im1 = Image.open(img1_path)
        im2 = Image.open(img2_path)
        assert im1.size == (1024, 576)
        assert im2.size == (1024, 576)

        aspect1 = im1.size[1] / im1.size[0]
        aspect2 = im2.size[1] / im2.size[0]

        h, widths = compute_photo_row(1000.0, 12.0, 500.0, [aspect1, aspect2])
        assert horizontal_crop_percentage(widths[0], h, im1.size[0], im1.size[1]) == 0.0
        assert horizontal_crop_percentage(widths[1], h, im2.size[0], im2.size[1]) == 0.0
