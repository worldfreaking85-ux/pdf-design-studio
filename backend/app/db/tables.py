"""Database tables."""
from datetime import datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, Float, Integer, LargeBinary, String, Text, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class AiModel(Base):
    """One entry in the app's model picker, or a hidden specialist model (e.g. OCR)."""

    __tablename__ = "ai_models"

    key: Mapped[str] = mapped_column(String(40), primary_key=True)
    label: Mapped[str] = mapped_column(String(60))
    hint: Mapped[str] = mapped_column(String(160), default="")
    # openai | anthropic | gemini | mistral | auto
    provider: Mapped[str] = mapped_column(String(20))
    # The provider's own model name (e.g. what their docs call the model). Empty = not usable yet.
    model_id: Mapped[str] = mapped_column(String(120), default="")
    vision: Mapped[bool] = mapped_column(Boolean, default=False)
    in_picker: Mapped[bool] = mapped_column(Boolean, default=True)
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    sort: Mapped[int] = mapped_column(Integer, default=0)


class ApiKey(Base):
    """One API key per AI company, encrypted with ND_SECRET_KEY (see crypto.py)."""

    __tablename__ = "api_keys"

    provider: Mapped[str] = mapped_column(String(20), primary_key=True)
    secret: Mapped[bytes] = mapped_column(LargeBinary)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class Usage(Base):
    """One AI call: which model answered, how much text, how long it took."""

    __tablename__ = "usage"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    task: Mapped[str] = mapped_column(String(20))
    model: Mapped[str] = mapped_column(String(40))
    chars_in: Mapped[int] = mapped_column(Integer, default=0)
    chars_out: Mapped[int] = mapped_column(Integer, default=0)
    ms: Mapped[int] = mapped_column(Integer, default=0)
    ok: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class StyleTemplate(Base):
    """Layout style learned from a reference newspaper page."""

    __tablename__ = "style_templates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(120))
    data: Mapped[dict[str, Any]] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class LearnedFile(Base):
    """A file from references/ or guide/ that was learned; read again only when it changes."""

    __tablename__ = "learned_files"

    # Relative to the project folder, with forward slashes.
    path: Mapped[str] = mapped_column(String(400), primary_key=True)
    size: Mapped[int] = mapped_column(Integer)
    mtime: Mapped[float] = mapped_column(Float)
    sha256: Mapped[str] = mapped_column(String(64))
    # design | news | guideline | guide_image
    kind: Mapped[str] = mapped_column(String(20))
    category: Mapped[str] = mapped_column(String(40))
    pages: Mapped[int] = mapped_column(Integer, default=0)
    # What could not be read (empty = everything).
    note: Mapped[str] = mapped_column(String(1000), default="")
    learned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class Example(Base):
    """One thing learned: a reference page, a story on it, a news text, a guideline or a correction made in the app."""

    __tablename__ = "examples"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    # page | story | news | guideline | guide_image | feedback | junk (a website line to clean out of news)
    kind: Mapped[str] = mapped_column(String(20), index=True)
    category: Mapped[str] = mapped_column(String(40), default="general", index=True)
    # False when the category is a guess (pages with mixed news in general/).
    category_known: Mapped[bool] = mapped_column(Boolean, default=True)
    # Source file (LearnedFile.path); empty for corrections made in the app.
    path: Mapped[str] = mapped_column(String(400), default="", index=True)
    page: Mapped[int] = mapped_column(Integer, default=0)
    text: Mapped[str] = mapped_column(Text, default="")
    data: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    # Embedding (float32) from an AI company's embedding model, and which model made it.
    vector: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    vector_model: Mapped[str] = mapped_column(String(80), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class TrainRun(Base):
    """One training of the learned models: how much data, which models, how accurate."""

    __tablename__ = "train_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    data: Mapped[dict[str, Any]] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
