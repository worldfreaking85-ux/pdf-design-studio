"""
Reads references/ and guide/ into examples in the database. Only new or changed
files are read; examples of deleted files are forgotten.

  references/<category>/designs/  PDF or images  → page + its stories (OCR, blocks, style)
  references/<category>/news/     .txt .md .docx → news text
  guide/<section>/                .md .txt       → guidelines (one per filled-in rule)
                                  images / PDF   → example pages for that section
"""
import asyncio
import hashlib
import html
import io
import re
import zipfile
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import pymupdf
from PIL import Image as PILImage
from PIL import ImageOps
from sqlalchemy import delete, select

from app.agents.reference import read_page
from app.config import settings
from app.db.database import Session
from app.db.tables import Example, LearnedFile
from app.schemas import CATEGORIES

from . import features
from .paths import PAGES, guide_dir, key, references_dir

IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}
PAGE_EXT = IMAGE_EXT | {".pdf"}
NEWS_EXT = {".txt", ".md", ".docx"}
GUIDE_TEXT_EXT = {".md", ".txt"}
# Long side of a page image: enough for newspaper text, small enough for PaddleOCR on 8 GB.
MAX_SIDE = 2200
MAX_TEXT = 20_000

# Words that tie a guideline to one category (English and Telugu).
CATEGORY_WORDS = {
    "accident": "accidents", "ప్రమాద": "accidents", "politic": "politics", "రాజకీయ": "politics",
    "crime": "crime", "నేర": "crime", "sport": "sports", "క్రీడ": "sports", "movie": "movies", "cinema": "movies",
    "సినిమా": "movies", "business": "business", "వ్యాపార": "business", "technolog": "technology", "టెక్": "technology",
    "health": "health", "ఆరోగ్య": "health", "education": "education", "విద్య": "education",
    "agricultur": "agriculture", "farm": "agriculture", "వ్యవసాయ": "agriculture", "రైతు": "agriculture",
    "international": "international", "అంతర్జాతీయ": "international",
}

Progress = Callable[[str, int, int], None]


@dataclass(frozen=True, slots=True)
class Source:
    path: Path
    key: str
    kind: str  # design | news | guideline | guide_image
    category: str
    section: str = ""


def scan() -> list[Source]:
    found: list[Source] = []
    refs = references_dir()
    if refs.is_dir():
        for folder in sorted(p for p in refs.iterdir() if p.is_dir()):
            category = folder.name.lower() if folder.name.lower() in CATEGORIES else "general"
            for sub, kind, exts in (("designs", "design", PAGE_EXT), ("news", "news", NEWS_EXT)):
                for f in sorted((folder / sub).rglob("*")) if (folder / sub).is_dir() else []:
                    if f.is_file() and f.suffix.lower() in exts:
                        found.append(Source(f, key(f), kind, category))
    guide = guide_dir()
    if guide.is_dir():
        for folder in sorted(p for p in guide.iterdir() if p.is_dir()):
            for f in sorted(folder.rglob("*")):
                ext = f.suffix.lower()
                if f.is_file() and (ext in GUIDE_TEXT_EXT or ext in PAGE_EXT):
                    kind = "guideline" if ext in GUIDE_TEXT_EXT else "guide_image"
                    found.append(Source(f, key(f), kind, "general", folder.name.lower()))
    return found


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


# --- text files -------------------------------------------------------------------------------

def read_text(path: Path) -> str:
    if path.suffix.lower() == ".docx":
        with zipfile.ZipFile(path) as z:
            xml = z.read("word/document.xml").decode("utf-8")
        paragraphs = re.findall(r"<w:p[ >].*?</w:p>", xml, re.S)
        return "\n".join(html.unescape("".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", p))) for p in paragraphs)
    data = path.read_bytes()
    if data[:2] in (b"\xff\xfe", b"\xfe\xff"):
        return data.decode("utf-16")
    return data.decode("utf-8-sig", errors="replace")


def split_news(text: str) -> list[str]:
    """One news per file; several are allowed when separated by a line of ---."""
    return [part.strip() for part in re.split(r"^\s*-{3,}\s*$", text, flags=re.M) if part.strip()]


def _category_in(text: str) -> str | None:
    low = text.lower()
    return next((cat for word, cat in CATEGORY_WORDS.items() if word in low), None)


def guidelines(text: str) -> list[dict[str, str]]:
    """Each filled-in rule under a ## heading. Template placeholders ("Font:" with nothing after) are skipped."""
    out, heading = [], None
    for raw in text.splitlines():
        line = raw.strip()
        if line.startswith("#"):
            heading = line.lstrip("#").strip() if line.startswith("##") else heading
            continue
        if heading is None:
            continue
        body = re.sub(r"^(?:[-*•]|\d+[.)])\s*", "", line).strip()
        if not body or body.endswith(":"):
            continue
        out.append({"heading": heading, "text": body, "category": _category_in(body) or ""})
    return out


# --- pages ------------------------------------------------------------------------------------

def page_count(path: Path) -> int:
    if path.suffix.lower() != ".pdf":
        return 1
    with pymupdf.open(path) as doc:
        return doc.page_count


def page_image(path: Path, index: int) -> tuple[bytes, int, int]:
    """Page `index` as a JPEG (long side at most MAX_SIDE), with its size in pixels."""
    if path.suffix.lower() == ".pdf":
        with pymupdf.open(path) as doc:
            p = doc[index]
            zoom = min(MAX_SIDE / max(p.rect.width, p.rect.height), 300 / 72)
            pix = p.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), colorspace=pymupdf.csRGB, alpha=False)
            return pix.tobytes("jpeg", jpg_quality=88), pix.width, pix.height
    with PILImage.open(path) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((MAX_SIDE, MAX_SIDE))
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=88)
        return buf.getvalue(), im.width, im.height


def _markdown(page: dict[str, Any]) -> str:
    return "\n\n".join(p.get("markdown", "") for p in (page.get("text") or {}).get("pages", []))


async def _read_pages(src: Source, sha: str, progress: Progress) -> tuple[list[Example], int, list[str]]:
    total = await asyncio.to_thread(page_count, src.path)
    count = min(total, settings.learn_max_pages) if settings.learn_max_pages else total
    known = src.category != "general"
    examples: list[Example] = []
    notes: list[str] = []
    PAGES.mkdir(parents=True, exist_ok=True)
    for i in range(count):
        progress(src.key, i + 1, count)
        image, width, height = await asyncio.to_thread(page_image, src.path, i)
        page = await read_page(image, "image/jpeg", task="bulk", vision=settings.learn_vision)
        image_name = f"{sha[:16]}-{i + 1}.jpg"
        await asyncio.to_thread((PAGES / image_name).write_bytes, image)
        blocks = page.get("blocks") or []
        page_features, stories = features.analyze(blocks)
        for part, reason in page["skipped"].items():
            notes.append(f"page {i + 1} {part}: {reason[:150]}")
        examples.append(Example(
            kind="page" if src.kind == "design" else "guide_image",
            category=src.category, category_known=known, path=src.key, page=i + 1,
            text=_markdown(page)[:MAX_TEXT],
            data={"name": src.path.name, "section": src.section, "image": image_name, "width": width, "height": height,
                  "features": page_features, "style": page.get("style"), "blocks": blocks},
        ))
        if src.kind == "design":
            examples += [
                Example(kind="story", category=src.category, category_known=known, path=src.key, page=i + 1,
                        text=f"{s['headline']}\n{s['body']}".strip()[:MAX_TEXT], data=s)
                for s in stories if s["headline"] or s["body"]
            ]
    return examples, count, notes


async def _examples(src: Source, sha: str, progress: Progress) -> tuple[list[Example], int, list[str]]:
    if src.kind in ("design", "guide_image"):
        return await _read_pages(src, sha, progress)
    progress(src.key, 1, 1)
    text = await asyncio.to_thread(read_text, src.path)
    if src.kind == "news":
        return [Example(kind="news", category=src.category, path=src.key, text=t[:MAX_TEXT], data={"name": src.path.name})
                for t in split_news(text)], 0, []
    rules = guidelines(text)
    return [Example(kind="guideline", category=r["category"] or "general", category_known=bool(r["category"]),
                    path=src.key, text=f"{r['heading']}: {r['text']}",
                    data={"section": src.section, "heading": r["heading"]})
            for r in rules], 0, []


async def _forget(paths: list[str]) -> None:
    async with Session() as session:
        await session.execute(delete(Example).where(Example.path.in_(paths)))
        await session.execute(delete(LearnedFile).where(LearnedFile.path.in_(paths)))
        await session.commit()


async def sync(progress: Progress) -> dict[str, Any]:
    """Learns new and changed files, forgets deleted ones. {"learned", "forgotten", "errors"}."""
    sources = await asyncio.to_thread(scan)
    async with Session() as session:
        known = {r.path: r for r in (await session.scalars(select(LearnedFile))).all()}
    gone = [p for p in known if p not in {s.key for s in sources}]
    if gone:
        await _forget(gone)
    learned: list[str] = []
    errors: dict[str, str] = {}
    for src in sources:
        try:
            st = src.path.stat()
        except OSError:
            continue
        row = known.get(src.key)
        if row and row.size == st.st_size and abs(row.mtime - st.st_mtime) < 1e-3:
            continue
        sha = await asyncio.to_thread(_sha256, src.path)
        if row and row.sha256 == sha and row.kind == src.kind and row.category == src.category:
            async with Session() as session:
                row.size, row.mtime = st.st_size, st.st_mtime
                await session.merge(row)
                await session.commit()
            continue
        try:
            examples, pages, notes = await _examples(src, sha, progress)
        except Exception as e:  # one unreadable file must not stop the rest
            examples, pages, notes = [], 0, [f"could not read: {e}"]
            errors[src.key] = str(e)
        async with Session() as session:
            await session.execute(delete(Example).where(Example.path == src.key))
            session.add_all(examples)
            await session.merge(LearnedFile(
                path=src.key, size=st.st_size, mtime=st.st_mtime, sha256=sha, kind=src.kind,
                category=src.category, pages=pages, note="; ".join(notes)[:1000],
            ))
            await session.commit()
        learned.append(src.key)
    return {"learned": learned, "forgotten": gone, "errors": errors}
