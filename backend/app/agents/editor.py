"""
Content intelligence: importance, category, headline, summary and related
stories for a batch of news. The app's layout engine then places the stories.
The AI model gets the editor's guidelines and what the learned models suggest;
when no AI model answers, the learned models plan the page alone.
"""
import logging
from typing import Any

import httpx

from app.learning import clean, suggest
from app.learning.learner import remember_junk
from app.learning.train import load
from app.prompts.editor import EDITOR_SYSTEM, LEAD_LAYOUTS
from app.providers import router as llm
from app.providers.base import Msg, ProviderError, parse_json
from app.schemas import CATEGORIES, NewsIn, PagePlan, PlanRequest, StoryPlan

log = logging.getLogger(__name__)

MAX_CHARS_PER_STORY = 4_000
MAX_JUMP_HEAD = 60
MAX_DECK = 200
# A subtitle with this share of its words from the headline only repeats it.
DECK_REPEAT = 0.6
STEM = 4
MAX_HIGHLIGHT = 90
MAX_HIGHLIGHTS = 4
# Fewer facts than this read better in the text than as a bullet box.
MIN_HIGHLIGHTS = 3
CLIPS = {"large", "medium", "small"}
SHAPES = {"rectangle", "rounded", "circle", "arch", "oval", "pill", "hexagon"}
MAX_HEADLINE = 160
MAX_OPTIONS = 3
MAX_FRONT = 12
ACCENTS = {"none", "label", "rule", "strap", "highlight", "reverse_banner"}
MAX_TAG = 24
# Red straps on a page: the lead's and one other major story's, like Eenadu.
MAX_STRAPS = 2
MAX_CAPTION = 120


def _stems(text: str) -> set[str]:
    """Start of every word: Telugu endings change ("భారీ", "భారీగా") but the start stays."""
    return {w[:STEM] for w in (clean.norm(w) for w in text.split()) if w}


def _repeats_headline(deck: str, headline: str) -> bool:
    """A subtitle made mostly of the headline's words adds nothing."""
    words = _stems(deck)
    return bool(words) and len(words & _stems(headline)) / len(words) >= DECK_REPEAT


def _clean_headline(headline: str) -> str:
    """Removes redundant self-repetition across headline parts (e.g. lead-in vs main punchline)."""
    h = headline.strip()
    for sep in ("..", "…", ":"):
        if sep in h:
            parts = [p.strip() for p in h.split(sep, 1)]
            if len(parts) == 2 and parts[0] and parts[1]:
                s1 = _stems(parts[0])
                s2 = _stems(parts[1])
                if s1 and s2:
                    overlap = len(s1 & s2) / min(len(s1), len(s2))
                    if overlap >= 0.5:
                        return parts[1] if len(parts[1]) >= len(parts[0]) else parts[0]
    return h


def _first_line(text: str) -> str:
    line = next((ln.strip() for ln in text.splitlines() if ln.strip()), "")
    return line[:90]


def _story(news: NewsIn, raw: dict[str, Any], known: set[str], learned: dict[str, Any], repeat_of: str | None) -> StoryPlan:
    """Model output is never trusted as-is: every field is checked and falls back to the learned models."""
    try:
        importance = min(10, max(1, int(raw.get("importance") or learned.get("importance") or 5)))
    except (TypeError, ValueError):
        importance = learned.get("importance") or 5
    category = next((c for c in (raw.get("category"), learned.get("category")) if c in CATEGORIES), "general")
    written = _clean_headline(str(raw.get("headline") or "").strip()[:MAX_HEADLINE])
    headline = written or _first_line(news.text)
    options = [_clean_headline(o.strip()) for o in raw.get("headline_options") or [] if isinstance(o, str) and 0 < len(o.strip()) <= MAX_HEADLINE]
    options = list(dict.fromkeys(o for o in options if o and o != headline))[:MAX_OPTIONS] if written else []
    related = [r for r in raw.get("related") or [] if isinstance(r, str) and r in known and r != news.id]
    jump_head = str(raw.get("jump_head") or "").strip()
    deck = str(raw.get("deck") or "").strip()
    highlights = [h.strip().lstrip("•●■-* ").strip() for h in raw.get("highlights") or [] if isinstance(h, str)]
    highlights = [h for h in highlights if 0 < len(h) <= MAX_HIGHLIGHT and not _repeats_headline(h, headline)][:MAX_HIGHLIGHTS]
    tag = str(raw.get("tag") or "").strip()
    caption = str(raw.get("caption") or "").strip()
    return StoryPlan(
        id=news.id,
        importance=importance,
        category=category,
        headline=headline,
        summary=str(raw.get("summary") or "").strip()[:400],
        related=related,
        size=learned.get("size"),
        text=news.text,
        jump_head=jump_head if 0 < len(jump_head) <= MAX_JUMP_HEAD else "",
        deck=deck if len(deck) <= MAX_DECK and not _repeats_headline(deck, headline) else "",
        highlights=highlights if len(highlights) >= MIN_HIGHLIGHTS else [],
        repeat_of=repeat_of,
        clip=(
            raw.get("clip")
            if raw.get("clip") in CLIPS
            else ("large" if importance >= 8 else "small" if importance <= 3 else "medium")
        ),
        headline_options=options,
        photo_shape=raw.get("photo_shape") if news.images and raw.get("photo_shape") in SHAPES else "rectangle",
        accent=raw.get("accent") if raw.get("accent") in ACCENTS else "none",
        tag=tag if len(tag) <= MAX_TAG else "",
        caption=caption if news.images and len(caption) <= MAX_CAPTION and not _repeats_headline(caption, headline) else "",
        composition=(
            raw.get("composition")
            if raw.get("composition") in {"lead", "secondary", "feature", "image_led", "brief", "sidebar", "strip"}
            else ("feature" if news.images >= 2 or category in {"movies", "sports"} else "brief" if len(news.text) < 500 else "secondary")
        ),
        image_treatment=(
            raw.get("image_treatment")
            if raw.get("image_treatment") in {"u_shape", "l_shape", "inset_portrait", "side_by_side", "collage_grid", "hero_with_companions", "full_width"}
            else "collage_grid" if news.images >= 4
            else "hero_with_companions" if news.images == 3
            else "side_by_side" if news.images == 2
            else ("inset_portrait" if raw.get("photo_shape") == "circle" else ("u_shape" if importance >= 8 else "l_shape")) if news.images == 1
            else "none"
        ),
        layout_intent=(
            raw.get("layout_intent")
            if raw.get("layout_intent") in {"standard", "u_shape", "l_shape", "boxed"}
            else ("u_shape" if importance >= 8 and news.images == 1 else "l_shape" if news.images == 1 else "standard")
        ),
        columns_recommended=(
            int(raw["columns_recommended"]) if str(raw.get("columns_recommended", "")).isdigit() and int(raw["columns_recommended"]) in {2, 3, 4, 6}
            else None
        ),
        headline_treatment=(
            raw.get("headline_treatment")
            if raw.get("headline_treatment") in {"standard", "reverse_strap", "highlight_panel", "accent"}
            else "reverse_strap" if raw.get("accent") == "reverse_banner"
            else "highlight_panel" if raw.get("accent") == "highlight"
            else "standard"
        ),
    )


def _front(raw: Any, lead: str, kept: list[StoryPlan]) -> list[str]:
    """The AI's front page: known stories printed once, the lead first. Empty when the AI gave none."""
    ids = {s.id for s in kept}
    picked = list(dict.fromkeys(i for i in raw if isinstance(i, str) and i in ids)) if isinstance(raw, list) else []
    if not picked:
        return []
    return [lead, *(i for i in picked if i != lead)][:MAX_FRONT]


def _repeats(news: list[NewsIn], data: dict[str, Any], found: dict[str, str]) -> dict[str, str]:
    """Repeats found by text overlap, plus those the AI saw that the texts confirm."""
    text = {n.id: n.text for n in news}
    out = dict(found)
    for s in data.get("stories") or []:
        if not isinstance(s, dict):
            continue
        copy, kept = s.get("id"), s.get("repeat_of")
        if copy in text and kept in text and copy != kept and copy not in out and kept not in out \
                and clean.overlap(text[copy], text[kept]) >= clean.SAME_STORY_AI:
            short, long_ = sorted((copy, kept), key=lambda i: len(text[i]))
            out[short] = long_
    return out


async def plan_page(req: PlanRequest) -> PagePlan:
    bundle = load()
    junk = clean.batch_junk([n.text for n in req.news])
    if junk:
        await remember_junk(sorted(junk))
    junk |= set((bundle or {}).get("junk") or [])
    news = [n.model_copy(update={"text": clean.clean(n.text, junk) or n.text}) for n in req.news]
    found = clean.repeats({n.id: n.text for n in news})
    req = req.model_copy(update={"news": news})
    learned = await suggest.suggest(req.news)
    hints = suggest.as_prompt(learned)
    system = f"{EDITOR_SYSTEM}\n\n{hints}" if hints else EDITOR_SYSTEM
    batch = "\n\n".join(f"[{n.id}] (photos: {n.images})\n{n.text[:MAX_CHARS_PER_STORY]}" for n in req.news)
    try:
        text, used = await llm.complete("plan", req.model, system, [Msg("user", batch)], json_mode=True, max_tokens=16000)
        data = parse_json(text)
    except (llm.NoModel, ProviderError, httpx.HTTPError) as e:
        if not learned["trained"]:
            raise
        log.warning("Planning model unavailable (%s) — planning with the learned models only", e)
        data, used = suggest.plan_without_ai(learned, req.news), None
    by_id = {s.get("id"): s for s in data.get("stories") or [] if isinstance(s, dict)}
    learned_by_id = {s["id"]: s for s in learned["stories"]}
    known = {n.id for n in req.news}
    repeat_of = _repeats(req.news, data, found)
    stories = sorted(
        (_story(n, by_id.get(n.id, {}), known, learned_by_id.get(n.id, {}), repeat_of.get(n.id)) for n in req.news),
        key=lambda s: -s.importance,
    )
    kept = [s for s in stories if not s.repeat_of]
    # A breaking label means something only when it is rare: the most important tagged story keeps it.
    for s in [s for s in kept if s.tag][1:]:
        s.tag = ""
    lead = data.get("lead_id") if data.get("lead_id") in known and data.get("lead_id") not in repeat_of else kept[0].id
    # House style when the AI gave the lead no colour of its own (or no AI planned): its subtitle on the red strap.
    for s in kept:
        if s.id == lead and s.deck and by_id.get(lead, {}).get("accent") not in ACCENTS:
            s.accent = "strap"
    straps = sorted((s for s in kept if s.accent == "strap"), key=lambda s: (s.id != lead, -s.importance))
    for s in straps[MAX_STRAPS:]:
        s.accent = "rule"
    layout = data.get("lead_layout")

    # Determine day edition composition mode:
    # Day A — Political / Major news dominates: single overwhelming lead
    # Day B — Visual / Sports / Entertainment led: rich image treatments and feature cards
    # Day C — Balanced local news: multiple significant stories shared across page
    if kept and (kept[0].importance >= 9 or kept[0].tag or (len(kept) >= 2 and kept[0].importance - kept[1].importance >= 2)):
        edition_mode = "lead_dominant"
        intent_notes = ["Dominant lead story anchors the front page hierarchy."]
    elif any(s.category in {"sports", "movies"} and s.image_treatment in {"side_by_side", "hero_with_companions", "collage_grid"} for s in kept[:3]):
        edition_mode = "image_led"
        intent_notes = ["Photo-led visual composition for sports and entertainment."]
    else:
        edition_mode = "balanced"
        intent_notes = ["Balanced multi-story composition across key reports."]

    for s in kept:
        if s.id == lead:
            s.composition = "image_led" if edition_mode == "image_led" and s.image_treatment != "none" else "lead"
            s.columns_recommended = 6 if edition_mode == "lead_dominant" else 4

    return PagePlan(
        lead_id=lead,
        layout=layout if layout in LEAD_LAYOUTS else None,
        edition_mode=edition_mode,
        intent_notes=intent_notes,
        stories=stories,
        front=_front(data.get("front_page"), lead, kept),
        model=used.label if used else ("Learned models" if learned["trained"] else ""),
        template=learned["template"],
        learned=learned["trained"],
    )
