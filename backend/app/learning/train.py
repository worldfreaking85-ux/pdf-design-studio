"""
Trains the learned models from the examples (scikit-learn, runs on this computer in seconds):

  search      letter n-gram index of every example, for similar-example search (RAG)
  category    classification — news text → category
  importance  classification — story length, photo, category → lead / major / minor
  sizes       regression — the same → story area, headline height, photo share
  templates   clustering — groups reference pages into layout templates
  layout      classification — number of stories, photos, category → template
  profiles    per-category medians, so even a few examples already help
  junk        website lines to clean out of news (seen across many news, or marked as junk)

Each model needs a minimum number of examples; until then it is skipped and the
report says how many more are needed.
"""
import math
import os
from collections import Counter
from datetime import UTC, datetime
from statistics import median
from typing import Any

import joblib
import numpy as np
from sklearn.cluster import KMeans
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import silhouette_score
from sklearn.model_selection import KFold, StratifiedKFold, cross_val_score
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from app.schemas import CATEGORIES

from . import clean
from .embed import from_blob
from .features import PAGE_FEATURES
from .paths import MODELS

VERSION = 1
MIN_CATEGORY = 6
MIN_STORIES = 10
MIN_PAGES_CLUSTER = 4
MIN_PAGES_LAYOUT = 6
MAX_TEMPLATES = 6
FEEDBACK_WEIGHT = 3.0
SEARCH_KINDS = ("story", "news", "feedback", "guideline", "page", "guide_image")
SEARCH_CHARS = 3_000


def _text_model() -> TfidfVectorizer:
    # Letter n-grams inside words: works for Telugu (words take suffixes) and English alike.
    return TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 4), sublinear_tf=True, max_features=300_000)


def story_x(chars: float, has_image: bool, category: str, headline_chars: float) -> list[float]:
    return [math.log1p(chars), float(has_image), math.log1p(headline_chars), *(float(category == c) for c in CATEGORIES)]


def layout_x(stories: float, images: float, category: str) -> list[float]:
    return [stories, images, *(float(category == c) for c in CATEGORIES)]


def importance_class(story: dict[str, Any]) -> str:
    if story.get("rank") == 1:
        return "lead"
    return "major" if story.get("importance", 0) >= 6 else "minor"


def _cv(n_samples: int, labels: list[str] | None = None) -> KFold | StratifiedKFold | None:
    if labels is not None:
        smallest = min(Counter(labels).values())
        return StratifiedKFold(min(5, smallest), shuffle=True, random_state=0) if smallest >= 2 else None
    return KFold(min(5, n_samples // 2), shuffle=True, random_state=0) if n_samples >= 6 else None


def _search(rows: list[dict[str, Any]]) -> dict[str, Any] | None:
    items = [r for r in rows if r["kind"] in SEARCH_KINDS and r["text"].strip()]
    if not items:
        return None
    vectorizer = _text_model()
    matrix = vectorizer.fit_transform([r["text"][:SEARCH_CHARS] for r in items])
    meta = [{"id": r["id"], "kind": r["kind"], "category": r["category"]} for r in items]
    # Embeddings from the model most examples were embedded with.
    models = Counter(r["vector_model"] for r in items if r["vector"])
    vectors = None
    if models:
        model = models.most_common(1)[0][0]
        idx = [i for i, r in enumerate(items) if r["vector"] and r["vector_model"] == model]
        vectors = {"model": model, "rows": np.array(idx), "matrix": np.stack([from_blob(items[i]["vector"]) for i in idx])}
    return {"vectorizer": vectorizer, "matrix": matrix, "meta": meta, "vectors": vectors}


def _category(rows: list[dict[str, Any]], report: dict[str, Any]) -> Any:
    items = [r for r in rows if r["category"] in CATEGORIES and r["text"].strip() and (
        r["kind"] in ("news", "feedback") or (r["kind"] == "story" and r["category_known"]))]
    labels = [r["category"] for r in items]
    if len(items) < MIN_CATEGORY or len(set(labels)) < 2:
        report["skipped"]["category"] = (f"needs {MIN_CATEGORY} news in at least 2 categories "
                                         f"(has {len(items)} in {len(set(labels))})")
        return None
    texts = [r["text"][:SEARCH_CHARS] for r in items]
    model = make_pipeline(_text_model(), LogisticRegression(max_iter=3000, class_weight="balanced", C=5.0))
    cv = _cv(len(items), labels)
    score = float(cross_val_score(model, texts, labels, cv=cv).mean()) if cv else None
    weights = [FEEDBACK_WEIGHT if r["kind"] == "feedback" else 1.0 for r in items]
    model.fit(texts, labels, logisticregression__sample_weight=weights)
    report["models"]["category"] = {"examples": len(items), "categories": len(set(labels)), "accuracy": score}
    return model


def _stories(rows: list[dict[str, Any]], report: dict[str, Any]) -> tuple[Any, Any]:
    items = [r for r in rows if r["kind"] == "story" and r["data"].get("area")]
    if len(items) < MIN_STORIES:
        msg = f"needs {MIN_STORIES} stories from reference pages (has {len(items)})"
        report["skipped"]["importance"] = report["skipped"]["sizes"] = msg
        return None, None
    x = np.array([story_x(r["data"]["chars"], r["data"]["image_share"] > 0, r["category"] if r["category_known"] else "general",
                          len(r["data"].get("headline", ""))) for r in items])
    labels = [importance_class(r["data"]) for r in items]
    importance = None
    if len(set(labels)) >= 2:
        importance = RandomForestClassifier(n_estimators=200, min_samples_leaf=2, class_weight="balanced", random_state=0)
        cv = _cv(len(items), labels)
        score = float(cross_val_score(importance, x, labels, cv=cv).mean()) if cv else None
        importance.fit(x, labels)
        report["models"]["importance"] = {"examples": len(items), "accuracy": score}
    else:
        report["skipped"]["importance"] = "every story has the same importance — add whole pages"
    y = np.array([[r["data"]["area"], r["data"]["headline_h"], r["data"]["image_share"]] for r in items])
    sizes = RandomForestRegressor(n_estimators=200, min_samples_leaf=2, random_state=0)
    cv = _cv(len(items))
    score = float(cross_val_score(sizes, x, y, cv=cv, scoring="r2").mean()) if cv else None
    sizes.fit(x, y)
    report["models"]["sizes"] = {"examples": len(items), "r2": score}
    return importance, sizes


def _templates(rows: list[dict[str, Any]], report: dict[str, Any]) -> tuple[list[dict[str, Any]], Any]:
    pages = [r for r in rows if r["kind"] == "page" and (r["data"].get("features") or {}).get("stories")]
    if not pages:
        report["skipped"]["templates"] = "needs reference pages where stories could be found"
        return [], None
    x = np.array([[r["data"]["features"][k] for k in PAGE_FEATURES] for r in pages])
    labels = np.zeros(len(pages), dtype=int)
    if len(pages) >= MIN_PAGES_CLUSTER:
        scaled = StandardScaler().fit_transform(x)
        best = (-1.0, labels)
        for k in range(2, min(MAX_TEMPLATES, len(pages) - 1) + 1):
            found = KMeans(n_clusters=k, n_init=10, random_state=0).fit_predict(scaled)
            if len(set(found)) > 1 and (score := silhouette_score(scaled, found)) > best[0]:
                best = (float(score), found)
        labels = best[1]
        report["models"]["templates"] = {"pages": len(pages), "templates": int(labels.max()) + 1, "silhouette": best[0]}
    else:
        report["skipped"]["templates"] = f"needs {MIN_PAGES_CLUSTER} pages to find templates (has {len(pages)}); using one"

    templates = []
    for t in range(int(labels.max()) + 1):
        idx = np.flatnonzero(labels == t)
        centre = x[idx].mean(axis=0)
        closest = pages[idx[np.argmin(np.linalg.norm(x[idx] - centre, axis=1))]]
        templates.append({
            "id": t,
            "pages": len(idx),
            "features": {k: round(float(v), 4) for k, v in zip(PAGE_FEATURES, centre)},
            "categories": dict(Counter(pages[i]["category"] for i in idx).most_common()),
            "example": {"id": closest["id"], "name": closest["data"].get("name"), "page": closest["page"],
                        "image": closest["data"].get("image"), "style": closest["data"].get("style")},
        })

    layout = None
    if len(templates) >= 2 and len(pages) >= MIN_PAGES_LAYOUT:
        lx = np.array([layout_x(r["data"]["features"]["stories"], r["data"]["features"]["images"], r["category"]) for r in pages])
        layout = KNeighborsClassifier(n_neighbors=min(3, len(pages))).fit(lx, labels)
        report["models"]["layout"] = {"pages": len(pages)}
    elif len(templates) >= 2:
        report["skipped"]["layout"] = f"needs {MIN_PAGES_LAYOUT} pages (has {len(pages)})"
    return templates, layout


def _profiles(rows: list[dict[str, Any]]) -> dict[str, dict[str, float]]:
    stories = [r for r in rows if r["kind"] == "story" and r["data"].get("area")]
    out = {}
    for cat in ("all", *CATEGORIES):
        group = [r["data"] for r in stories if cat == "all" or (r["category"] == cat and r["category_known"])]
        if group:
            out[cat] = {
                "stories": len(group),
                "area": median(s["area"] for s in group),
                "headline_h": median(s["headline_h"] for s in group),
                "image_share": median(s["image_share"] for s in group),
                "with_photo": sum(1 for s in group if s["images"]) / len(group),
            }
    return out


def _junk(rows: list[dict[str, Any]], report: dict[str, Any]) -> list[str]:
    marked = {clean.norm(r["text"]) for r in rows if r["kind"] == "junk"}
    news = [r["text"] for r in rows if r["kind"] == "news"]
    found = clean.batch_junk(news) if len(news) >= clean.REPEAT_MIN else set()
    junk = sorted(k for k in marked | found if k)
    report["models"]["junk"] = {"lines": len(junk)}
    return junk


def train_all(rows: list[dict[str, Any]]) -> dict[str, Any]:
    """Trains every model that has enough examples and saves them. Returns the report."""
    report: dict[str, Any] = {
        "trained_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "examples": dict(Counter(r["kind"] for r in rows)),
        "models": {},
        "skipped": {},
    }
    junk = _junk(rows, report)
    rows = [{**r, "text": clean.clean(r["text"], set(junk))} if r["kind"] in ("news", "feedback") else r for r in rows]
    importance, sizes = _stories(rows, report)
    templates, layout = _templates(rows, report)
    bundle = {
        "version": VERSION,
        "search": _search(rows),
        "category": _category(rows, report),
        "importance": importance,
        "sizes": sizes,
        "templates": templates,
        "layout": layout,
        "profiles": _profiles(rows),
        "junk": junk,
        "report": report,
    }
    MODELS.parent.mkdir(parents=True, exist_ok=True)
    tmp = MODELS.with_suffix(".tmp")
    joblib.dump(bundle, tmp, compress=3)
    os.replace(tmp, MODELS)
    return report


_cache: tuple[float, dict[str, Any]] | None = None


def load() -> dict[str, Any] | None:
    """The saved models (reloaded when a newer training is saved), or None before the first training."""
    global _cache
    try:
        mtime = MODELS.stat().st_mtime
    except OSError:
        return None
    if _cache is None or _cache[0] != mtime:
        bundle = joblib.load(MODELS)
        if bundle.get("version") != VERSION:
            return None
        _cache = (mtime, bundle)
    return _cache[1]
