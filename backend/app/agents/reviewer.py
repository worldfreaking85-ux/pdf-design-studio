"""Vision check of a finished page: what the art director would fix, and how the layout engine can fix it."""
from typing import Any

from app.agents.editor import ACCENTS, MAX_CAPTION
from app.learning import rag
from app.learning.suggest import as_prompt
from app.prompts.editor import LEAD_LAYOUTS
from app.prompts.reviewer import REVIEW_SYSTEM
from app.providers import router as llm
from app.providers.base import Image, Msg, parse_json
from app.schemas import Issue, Review, ReviewFixes, ReviewRequest

SEVERITIES = {"low", "medium", "high"}
MAX_HEADLINE = 160


def _box(raw: Any) -> list[float] | None:
    if not (isinstance(raw, list) and len(raw) == 4):
        return None
    try:
        x0, y0, x1, y1 = (min(1.0, max(0.0, float(v))) for v in raw)
    except (TypeError, ValueError):
        return None
    return [x0, y0, x1, y1] if x1 > x0 and y1 > y0 else None


def _fixes(raw: Any) -> ReviewFixes:
    """Model output is never trusted as-is: only known fields with sane values pass."""
    if not isinstance(raw, dict):
        return ReviewFixes()
    importance: dict[str, int] = {}
    for k, v in (raw.get("importance") or {}).items() if isinstance(raw.get("importance"), dict) else ():
        try:
            importance[str(k)] = min(10, max(1, int(v)))
        except (TypeError, ValueError):
            continue
    headline = raw.get("headline") if isinstance(raw.get("headline"), dict) else {}
    accent = raw.get("accent") if isinstance(raw.get("accent"), dict) else {}
    caption = raw.get("caption") if isinstance(raw.get("caption"), dict) else {}
    layout = raw.get("lead_layout")
    lead = raw.get("lead_id")
    return ReviewFixes(
        lead_id=lead if isinstance(lead, str) and lead else None,
        lead_layout=layout if layout in LEAD_LAYOUTS else None,
        drop_highlights=raw.get("drop_highlights") is True,
        importance=importance,
        headline={str(k): v.strip()[:MAX_HEADLINE] for k, v in headline.items() if isinstance(v, str) and v.strip()},
        accent={str(k): v for k, v in accent.items() if v in ACCENTS},
        caption={str(k): v.strip() for k, v in caption.items() if isinstance(v, str) and len(v.strip()) <= MAX_CAPTION},
    )


async def review_page(req: ReviewRequest) -> Review:
    rules = as_prompt({"guidelines": await rag.guidelines(), "stories": []})
    system = f"{REVIEW_SYSTEM}\n\n{rules}" if rules else REVIEW_SYSTEM
    text = "\n\n".join(t for t in (req.notes or "Review this newspaper page.", req.page) if t)
    msg = Msg("user", text, [Image(req.mime, req.image)])
    reply, used = await llm.complete("review", req.model, system, [msg], json_mode=True, max_tokens=8000)
    data = parse_json(reply)
    issues = [
        Issue(
            kind=str(i.get("kind") or "layout")[:40],
            message=str(i.get("message") or "")[:300],
            severity=i.get("severity") if i.get("severity") in SEVERITIES else "medium",
            box=_box(i.get("box")),
        )
        for i in data.get("issues") or []
        if isinstance(i, dict) and i.get("message")
    ][:15]
    try:
        score = min(10.0, max(0.0, float(data.get("score", 0))))
    except (TypeError, ValueError):
        score = 0.0
    return Review(score=score, issues=issues, model=used.label if used else "", fixes=_fixes(data.get("fixes")))
