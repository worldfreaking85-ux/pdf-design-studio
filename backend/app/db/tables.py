"""Database tables."""
from datetime import datetime
from typing import Any

from sqlalchemy import JSON, BigInteger, Boolean, DateTime, Float, Integer, LargeBinary, String, Text, func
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


class User(Base):
    """User accounts stored in PostgreSQL."""

    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(160), unique=True, index=True)
    password: Mapped[str] = mapped_column(String(200))
    role: Mapped[str] = mapped_column(String(60), default="Editor")
    initials: Mapped[str] = mapped_column(String(10), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class NewsArticle(Base):
    """News articles saved by editors."""

    __tablename__ = "news_articles"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    n: Mapped[int] = mapped_column(Integer, default=1)
    title: Mapped[str] = mapped_column(String(500), default="")
    subtitle: Mapped[str] = mapped_column(String(500), default="")
    body: Mapped[str] = mapped_column(Text, default="")
    category: Mapped[str] = mapped_column(String(60), default="general")
    importance: Mapped[int] = mapped_column(Integer, default=5)
    images: Mapped[list[str]] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Edition(Base):
    """Saved newspaper editions/pages layout JSON."""

    __tablename__ = "editions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(200), default="Untitled Edition")
    data: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class PasswordResetOtp(Base):
    """Temporary 6-digit OTP codes for password reset."""

    __tablename__ = "password_reset_otps"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(160), index=True)
    otp: Mapped[str] = mapped_column(String(10))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    used: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class PaperHistory(Base):
    """Per-user persistent newspaper design history."""

    __tablename__ = "paper_history"

    id: Mapped[str] = mapped_column(String(192), primary_key=True)
    user_email: Mapped[str] = mapped_column(String(160), index=True)
    paper_id: Mapped[str] = mapped_column(String(80))
    title: Mapped[str] = mapped_column(String(300), default="Untitled Newspaper")
    page_count: Mapped[int] = mapped_column(Integer, default=1)
    news_count: Mapped[int] = mapped_column(Integer, default=0)
    updated_at: Mapped[int] = mapped_column(BigInteger, default=0, index=True)
    data: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)


class ReporterLink(Base):
    """Shareable reporter submission link owned by an editor."""

    __tablename__ = "reporter_links"

    token: Mapped[str] = mapped_column(String(64), primary_key=True)
    editor_email: Mapped[str] = mapped_column(String(160), index=True)
    edition_name: Mapped[str] = mapped_column(String(160), default="NewsDesk")
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[int] = mapped_column(BigInteger, default=0)


class Reporter(Base):
    """Registered field reporter bound to a device + live selfie, pending editor approval."""

    __tablename__ = "reporters"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    link_token: Mapped[str] = mapped_column(String(64), index=True)
    name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str] = mapped_column(String(40), default="")
    email: Mapped[str] = mapped_column(String(160), default="")
    area: Mapped[str] = mapped_column(String(120), default="")
    device_id: Mapped[str] = mapped_column(String(120), index=True)
    device_info: Mapped[str] = mapped_column(String(300), default="")
    selfie_data: Mapped[str] = mapped_column(Text, default="")
    # pending | approved | rejected
    status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    created_at: Mapped[int] = mapped_column(BigInteger, default=0)


class SecurityAlert(Base):
    """Security notifications when a reporter link is opened on a new/unrecognized device."""

    __tablename__ = "security_alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    link_token: Mapped[str] = mapped_column(String(64), index=True)
    editor_email: Mapped[str] = mapped_column(String(160), index=True)
    reporter_name: Mapped[str] = mapped_column(String(120), default="")
    reporter_phone: Mapped[str] = mapped_column(String(40), default="")
    device_id: Mapped[str] = mapped_column(String(120), default="")
    device_info: Mapped[str] = mapped_column(String(300), default="")
    message: Mapped[str] = mapped_column(String(500), default="")
    seen: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[int] = mapped_column(BigInteger, default=0)


class ReporterSubmission(Base):
    """News stories + compressed images submitted by approved reporters."""

    __tablename__ = "reporter_submissions"

    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    link_token: Mapped[str] = mapped_column(String(64), index=True)
    reporter_id: Mapped[str] = mapped_column(String(64), index=True)
    reporter_name: Mapped[str] = mapped_column(String(120), default="")
    reporter_area: Mapped[str] = mapped_column(String(120), default="")
    title: Mapped[str] = mapped_column(String(500), default="")
    subtitle: Mapped[str] = mapped_column(String(500), default="")
    body: Mapped[str] = mapped_column(Text, default="")
    images: Mapped[list[str]] = mapped_column(JSON, default=list)
    # pending | imported | rejected
    status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    created_at: Mapped[int] = mapped_column(BigInteger, default=0)


