"""
From the blocks found on a page (PaddleOCR or DocLayout-YOLO: label + box as page
fractions + text) to the page's design: columns, stories, how big each story,
headline and photo is. Boxes are fractions of the page, so pages of any size compare.
"""
import math
from dataclasses import dataclass
from statistics import median
from typing import Any

TITLE = {"doc_title", "paragraph_title", "title"}
TEXT = {"text", "plain text", "abstract", "content", "aside_text", "reference_content"}
IMAGE = {"image", "figure", "chart", "header_image", "footer_image", "seal"}
CAPTION = {"figure_title", "figure_caption", "table_caption", "chart_title", "vision_footnote"}

# Same order everywhere (clustering, the layout classifier).
PAGE_FEATURES = (
    "columns", "stories", "images", "image_share", "title_share", "text_share",
    "lead_area", "lead_headline", "mean_headline", "lead_y", "lead_image",
)

MIN_STORY_AREA = 0.003
# A block belongs to the closest headline above it that shares at least this much of its width.
MIN_OVERLAP = 0.3


def kind(label: str) -> str:
    label = label.lower()
    if label in TITLE:
        return "title"
    if label in TEXT:
        return "text"
    if label in IMAGE:
        return "image"
    if label in CAPTION:
        return "caption"
    return "other"


@dataclass(slots=True)
class Box:
    kind: str
    x0: float
    y0: float
    x1: float
    y1: float
    text: str

    @property
    def w(self) -> float:
        return self.x1 - self.x0

    @property
    def h(self) -> float:
        return self.y1 - self.y0

    @property
    def area(self) -> float:
        return self.w * self.h


def boxes(blocks: list[dict[str, Any]]) -> list[Box]:
    out = []
    for b in blocks:
        try:
            x0, y0, x1, y1 = (min(1.0, max(0.0, float(v))) for v in b["box"])
        except (KeyError, TypeError, ValueError):
            continue
        if x1 > x0 and y1 > y0:
            out.append(Box(kind(str(b.get("label", ""))), x0, y0, x1, y1, " ".join(str(b.get("text") or "").split())))
    return out


def columns(bs: list[Box]) -> int:
    widths = [b.w for b in bs if b.kind == "text" and b.w < 0.6 and b.h > 0.01]
    if not widths:
        return 1
    return max(1, min(12, round(1 / median(widths))))


def stories(bs: list[Box], cols: int) -> list[dict[str, Any]]:
    """Each headline with the text, photos and captions under it, largest story first."""
    titles = sorted((b for b in bs if b.kind == "title"), key=lambda b: b.y0)
    members: dict[int, list[Box]] = {i: [] for i in range(len(titles))}
    for b in bs:
        if b.kind not in ("text", "image", "caption"):
            continue
        owner = None
        for i, t in enumerate(titles):
            if t.y0 > b.y0 + 0.01:
                break
            if min(t.x1, b.x1) - max(t.x0, b.x0) >= MIN_OVERLAP * min(b.w, t.w):
                owner = i
        if owner is not None:
            members[owner].append(b)

    out = []
    for i, t in enumerate(titles):
        parts = members[i]
        if not any(p.kind in ("text", "image") for p in parts):
            continue
        group = [t, *parts]
        x0, y0 = min(b.x0 for b in group), min(b.y0 for b in group)
        x1, y1 = max(b.x1 for b in group), max(b.y1 for b in group)
        area = (x1 - x0) * (y1 - y0)
        if area < MIN_STORY_AREA:
            continue
        body = "\n".join(p.text for p in sorted(parts, key=lambda p: (p.y0, p.x0)) if p.kind == "text" and p.text)
        image_area = sum(p.area for p in parts if p.kind == "image")
        out.append({
            "headline": t.text,
            "body": body,
            "box": [round(x0, 4), round(y0, 4), round(x1, 4), round(y1, 4)],
            "area": round(area, 5),
            "headline_h": round(t.h, 5),
            "image_share": round(min(1.0, image_area / area), 4),
            "images": sum(1 for p in parts if p.kind == "image"),
            "chars": len(body),
            "col_span": max(1, round((x1 - x0) * cols)),
        })
    out.sort(key=lambda s: -s["area"])
    if out:
        biggest = out[0]["area"]
        for rank, s in enumerate(out, 1):
            s["rank"] = rank
            s["importance"] = max(1, min(10, round(10 * math.sqrt(s["area"] / biggest))))
    return out


def page(bs: list[Box], story_list: list[dict[str, Any]], cols: int) -> dict[str, float]:
    heads = [s["headline_h"] for s in story_list]
    lead = story_list[0] if story_list else None
    return {
        "columns": float(cols),
        "stories": float(len(story_list)),
        "images": float(sum(1 for b in bs if b.kind == "image")),
        "image_share": min(1.0, sum(b.area for b in bs if b.kind == "image")),
        "title_share": min(1.0, sum(b.area for b in bs if b.kind == "title")),
        "text_share": min(1.0, sum(b.area for b in bs if b.kind == "text")),
        "lead_area": lead["area"] if lead else 0.0,
        "lead_headline": lead["headline_h"] if lead else 0.0,
        "mean_headline": sum(heads) / len(heads) if heads else 0.0,
        "lead_y": (lead["box"][1] + lead["box"][3]) / 2 if lead else 0.0,
        "lead_image": 1.0 if lead and lead["images"] else 0.0,
    }


def analyze(blocks: list[dict[str, Any]]) -> tuple[dict[str, float], list[dict[str, Any]]]:
    """(page features, stories) for one page."""
    bs = boxes(blocks)
    cols = columns(bs)
    story_list = stories(bs, cols)
    return page(bs, story_list, cols), story_list
