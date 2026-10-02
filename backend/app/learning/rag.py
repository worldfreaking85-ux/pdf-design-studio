"""
Retrieval for the page planner: the guidelines, and the examples from real
newspapers most similar to a new story, ranked by how useful they are.
"""
from typing import Any

import numpy as np
from sqlalchemy import select

from app.db.database import Session
from app.db.tables import Example

from . import embed
from .train import load

SECTIONS = ("page", "title", "subtitle", "paragraph", "images", "color", "spacing", "bullets")
MAX_GUIDELINES = 800

# Ranking: similarity first, then these boosts.
SAME_CATEGORY = 0.15
FROM_EDITOR = 0.10  # corrections made in the app beat what was read from files
HAS_HEADLINE = 0.05
LOCAL_WEIGHT = 0.4  # with embeddings: 40% letter match, 60% meaning
# Below this, texts only share common letters, not a topic.
MIN_SIMILARITY = 0.1


async def similar(
    texts: list[str], *, category: str | None = None, kinds: tuple[str, ...] = ("story", "news", "feedback"), k: int = 3
) -> list[list[dict[str, Any]]]:
    """For each text, the k best examples: {"id", "kind", "category", "score", "headline", "text", "data"}."""
    bundle = load()
    search = bundle and bundle["search"]
    if not search or not texts:
        return [[] for _ in texts]
    meta = search["meta"]
    scores = (search["vectorizer"].transform(texts) @ search["matrix"].T).toarray()
    vectors = search["vectors"]
    if vectors and (found := await embed.embed(texts, query=True)) and found[0] == vectors["model"]:
        meaning = found[1] @ vectors["matrix"].T
        rows = vectors["rows"]
        scores[:, rows] = LOCAL_WEIGHT * scores[:, rows] + (1 - LOCAL_WEIGHT) * meaning

    allowed = np.array([m["kind"] in kinds for m in meta])
    boost = np.array([FROM_EDITOR * (m["kind"] == "feedback") + HAS_HEADLINE * (m["kind"] == "story") for m in meta])
    picks: list[list[tuple[int, float]]] = []
    for row in scores:
        ranked = row + boost
        if category:
            ranked = ranked + SAME_CATEGORY * np.array([m["category"] == category for m in meta])
        ranked[~allowed | (row < MIN_SIMILARITY)] = -np.inf
        top = [int(i) for i in np.argsort(-ranked)[:k] if np.isfinite(ranked[i])]
        picks.append([(meta[i]["id"], round(float(ranked[i]), 3)) for i in top])

    ids = {i for p in picks for i, _ in p}
    async with Session() as session:
        found_rows = {r.id: r for r in (await session.scalars(select(Example).where(Example.id.in_(ids)))).all()}
    out = []
    for p in picks:
        items = []
        for i, score in p:
            r = found_rows.get(i)
            if r is None:  # forgotten since the last training
                continue
            headline = r.data.get("headline") or r.text.split("\n", 1)[0]
            items.append({"id": r.id, "kind": r.kind, "category": r.category, "score": score,
                          "headline": headline[:160], "text": r.text[:400], "data": r.data})
        out.append(items)
    return out


async def guidelines(category: str | None = None) -> list[dict[str, str]]:
    """Every rule from guide/, general rules and the given category's first, grouped by section."""
    async with Session() as session:
        rows = (await session.scalars(select(Example).where(Example.kind == "guideline").order_by(Example.id))).all()
    order = {s: i for i, s in enumerate(SECTIONS)}
    picked = [r for r in rows if not r.category_known or category is None or r.category == category]
    picked.sort(key=lambda r: (order.get(r.data.get("section", ""), len(order)), r.category_known))
    return [{"section": r.data.get("section", ""), "category": r.category if r.category_known else "", "text": r.text}
            for r in picked[:MAX_GUIDELINES]]
