"""
Embeddings — pretrained models from Gemini or OpenAI that turn a text into numbers
so stories about the same kind of event land close together, in Telugu or English.
Optional: without them, similar examples are found by matching letters (train.py).
"""
import logging

import httpx
import numpy as np

from app.catalog import catalog
from app.config import settings
from app.http import client
from app.providers.base import ProviderError, raise_for_status

log = logging.getLogger(__name__)

DIMS = 768
BATCH = 64
MAX_CHARS = 6_000
DEFAULTS = (("gemini", "gemini-embedding-001"), ("openai", "text-embedding-3-small"))
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:batchEmbedContents"
OPENAI_URL = "https://api.openai.com/v1/embeddings"

# Embedding models that refused this session (wrong name, no access) — not asked again until restart.
_refused: set[str] = set()


def embedder() -> tuple[str, str] | None:
    """(company, model) used for embeddings, or None when none is connected."""
    choice = settings.embed_model.strip()
    if settings.fake_llm or choice == "off":
        return None
    options = [tuple(choice.split(":", 1))] if ":" in choice else DEFAULTS
    for provider, model in options:
        if provider in catalog.keys and f"{provider}:{model}" not in _refused:
            return provider, model
    return None


def name() -> str:
    e = embedder()
    return f"{e[0]}:{e[1]}" if e else ""


async def _gemini(key: str, model: str, texts: list[str], query: bool) -> list[list[float]]:
    task = "RETRIEVAL_QUERY" if query else "RETRIEVAL_DOCUMENT"
    body = {"requests": [
        {"model": f"models/{model}", "content": {"parts": [{"text": t}]}, "taskType": task, "outputDimensionality": DIMS}
        for t in texts
    ]}
    resp = await client().post(GEMINI_URL.format(model=model), json=body, headers={"x-goog-api-key": key})
    await raise_for_status(resp, "Gemini embeddings")
    return [e["values"] for e in resp.json()["embeddings"]]


async def _openai(key: str, model: str, texts: list[str], query: bool) -> list[list[float]]:
    body = {"model": model, "input": texts, "dimensions": DIMS}
    resp = await client().post(OPENAI_URL, json=body, headers={"Authorization": f"Bearer {key}"})
    await raise_for_status(resp, "OpenAI embeddings")
    return [d["embedding"] for d in sorted(resp.json()["data"], key=lambda d: d["index"])]


async def embed(texts: list[str], *, query: bool = False) -> tuple[str, np.ndarray] | None:
    """(model name, one unit-length row per text), or None when no embedding model answers."""
    e = embedder()
    if not e or not texts:
        return None
    provider, model = e
    fn = _gemini if provider == "gemini" else _openai
    rows: list[list[float]] = []
    try:
        for i in range(0, len(texts), BATCH):
            batch = [t[:MAX_CHARS] or " " for t in texts[i : i + BATCH]]
            rows += await fn(catalog.keys[provider], model, batch, query)
    except (ProviderError, httpx.HTTPError, KeyError, ValueError) as err:
        if not (isinstance(err, ProviderError) and err.retryable):
            _refused.add(f"{provider}:{model}")
        log.warning("Embeddings from %s:%s failed: %s", provider, model, err)
        return None
    vectors = np.asarray(rows, dtype=np.float32)
    vectors /= np.maximum(np.linalg.norm(vectors, axis=1, keepdims=True), 1e-9)
    return f"{provider}:{model}", vectors


def to_blob(vector: np.ndarray) -> bytes:
    return vector.astype(np.float32).tobytes()


def from_blob(blob: bytes) -> np.ndarray:
    return np.frombuffer(blob, dtype=np.float32)
