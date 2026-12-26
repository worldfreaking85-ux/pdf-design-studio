"""
What the learned models say about a batch of new news: category, importance,
sizes, the layout template, similar real headlines and the guidelines. The page
planner gives this to the AI model, and uses it alone when no AI model answers.
"""
import json
import re
from pathlib import Path
from collections import Counter
from typing import Any

from app.schemas import CATEGORIES, NewsIn

from . import rag
from .train import layout_x, load, story_x

IMPORTANCE_POINTS = {"lead": 10.0, "major": 6.5, "minor": 3.0}
MAX_PROMPT_GUIDELINES = 800


def _first_line(text: str) -> str:
    return next((ln.strip() for ln in text.splitlines() if ln.strip()), "")[:160]


def _size(bundle: dict[str, Any], x: list[float], category: str) -> dict[str, float] | None:
    if bundle["sizes"] is not None:
        area, headline, photo = bundle["sizes"].predict([x])[0]
    elif profile := bundle["profiles"].get(category) or bundle["profiles"].get("all"):
        area, headline, photo = profile["area"], profile["headline_h"], profile["image_share"]
    else:
        return None
    return {"area": round(float(area), 4), "headline": round(float(headline), 4), "image_share": round(float(photo), 3)}


def _template(bundle: dict[str, Any], stories: list[dict[str, Any]], images: int) -> dict[str, Any] | None:
    templates = bundle["templates"]
    if not templates:
        return None
    main = Counter(s["category"] or "general" for s in stories).most_common(1)[0][0]
    if bundle["layout"] is not None:
        tid = int(bundle["layout"].predict([layout_x(len(stories), images, main)])[0])
    else:
        tid = max(templates, key=lambda t: (t["categories"].get(main, 0), t["pages"]))["id"]
    return next(t for t in templates if t["id"] == tid)


async def suggest(news: list[NewsIn], *, examples: bool = True) -> dict[str, Any]:
    bundle = load()
    guidelines = await rag.guidelines()
    if bundle is None:
        return {"trained": False, "stories": [], "order": [n.id for n in news], "template": None, "guidelines": guidelines}

    texts = [n.text for n in news]
    categories: list[tuple[str | None, float]] = [(None, 0.0)] * len(news)
    if bundle["category"] is not None:
        probs = bundle["category"].predict_proba(texts)
        classes = bundle["category"].classes_
        categories = [(str(classes[p.argmax()]), float(p.max())) for p in probs]

    similar = await rag.similar(texts, kinds=("story", "feedback")) if examples else [[] for _ in news]
    stories = []
    for n, (category, confidence), like in zip(news, categories, similar):
        cat = category if category in CATEGORIES else "general"
        x = story_x(len(n.text), n.images > 0, cat, len(_first_line(n.text)))
        importance = None
        if bundle["importance"] is not None:
            p = dict(zip(bundle["importance"].classes_, bundle["importance"].predict_proba([x])[0]))
            importance = max(1, min(10, round(sum(IMPORTANCE_POINTS[c] * v for c, v in p.items()))))
        stories.append({
            "id": n.id,
            "category": category,
            "confidence": round(confidence, 2),
            "importance": importance,
            "size": _size(bundle, x, cat),
            "similar": [{"headline": e["headline"], "category": e["category"], "score": e["score"]} for e in like],
        })
    order = [s["id"] for s in sorted(stories, key=lambda s: -(s["importance"] or 0))]
    return {
        "trained": True,
        "trained_at": bundle["report"]["trained_at"],
        "stories": stories,
        "order": order,
        "template": _template(bundle, stories, sum(n.images for n in news)),
        "guidelines": guidelines,
    }


def as_prompt(learned: dict[str, Any]) -> str:
    """The suggestions as instructions for the planning model ('' when nothing has been learned)."""
    lines: list[str] = []
    if learned["guidelines"]:
        lines.append("The editor's guidelines — follow them:")
        lines += [f"- [{g['section']}{'/' + g['category'] if g['category'] else ''}] {g['text']}"
                  for g in learned["guidelines"][:MAX_PROMPT_GUIDELINES]]
    if learned["stories"]:
        lines.append("\nWhat models trained on real Telugu newspapers suggest (use as hints, your judgement decides):")
        for s in learned["stories"]:
            hints = []
            if s["category"]:
                hints.append(f"category {s['category']} ({s['confidence']:.0%} sure)")
            if s["importance"]:
                hints.append(f"importance about {s['importance']}/10")
            if s["similar"]:
                hints.append("similar published headlines: " + " | ".join(e["headline"] for e in s["similar"] if e["headline"]))
            if hints:
                lines.append(f"[{s['id']}] " + "; ".join(hints))
    return "\n".join(lines).strip()


_MODEL = json.loads(Path(__file__).with_name("priority.json").read_text(encoding="utf8"))


def _priority(text: str) -> int:
    score = _MODEL["intercept"] + sum(f["weight"] for f in _MODEL["features"]
                                     if re.search(f["pattern"], text[:420], re.I))
    return max(1, min(10, int(score + 0.5)))


def plan_without_ai(learned: dict[str, Any], news: list[NewsIn]) -> dict[str, Any]:
    """A page plan from the learned models alone, in the planning model's reply shape."""
    by_id = {s["id"]: s for s in learned["stories"]}
    stories = [{
        "id": n.id,
        "importance": (by_id.get(n.id) or {}).get("importance") or _priority(n.text),
        "category": (by_id.get(n.id) or {}).get("category") or "general",
        "headline": _first_line(n.text),
        "summary": "",
        "related": [],
    } for n in news]
    lead = max(stories, key=lambda s: s["importance"])["id"] if stories else ""
    return {"lead_id": lead, "stories": stories}
