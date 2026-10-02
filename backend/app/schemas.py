"""Request / response shapes shared by the routes (the API contract with the desktop app)."""
from typing import Literal

from pydantic import BaseModel, Field

Mode = Literal["agent", "plan", "ask"]

CATEGORIES = (
    "politics", "movies", "sports", "accidents", "crime", "business", "technology",
    "health", "education", "agriculture", "international", "general",
)


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=20_000)


class ChatRequest(BaseModel):
    model: str = "auto"
    mode: Mode = "ask"
    messages: list[ChatTurn] = Field(min_length=1, max_length=40)
    # Facts about the open edition (news waiting, pages…), written by the app.
    context: str = Field("", max_length=20_000)


class NewsIn(BaseModel):
    id: str = Field(max_length=64)
    text: str = Field(max_length=50_000)
    images: int = Field(0, ge=0, le=50)


class PlanRequest(BaseModel):
    model: str = "auto"
    news: list[NewsIn] = Field(min_length=1, max_length=200)


class StoryPlan(BaseModel):
    id: str
    importance: int = Field(ge=1, le=10)
    category: str
    headline: str
    summary: str
    related: list[str]
    # Learned from the reference papers, as page fractions: {"area", "headline", "image_share"}.
    size: dict[str, float] | None = None
    # The story text without website lines and repeated sentences.
    text: str = ""
    # Short subheading where the story continues on an inside page.
    jump_head: str = ""
    # One line with the main fact, printed in a coloured band under the headline.
    deck: str = ""
    # Bullet points printed before the lead story's text.
    highlights: list[str] = []
    # The same news pasted again: the id of the copy that is kept.
    repeat_of: str | None = None
    # Space a front-page story gets: "large", "medium" or "small"; None inside.
    clip: str | None = None
    # Other headlines in the same style, shorter and longer: the layout picks the one that fits its space.
    headline_options: list[str] = []
    # Outline of the story's photo: "rectangle", "rounded" or "circle" (a portrait the text wraps around).
    photo_shape: str = "rectangle"
    # Colour: "none", "label" (house-colour section label), "rule" (label and a colour line) or "strap" (deck on a red band).
    accent: str = "none"
    # "Breaking"-style label printed white on red; "" for almost every story.
    tag: str = ""
    # One line under the story's photo: who, what, where; "" for none.
    caption: str = ""
    # Adaptive composition: "lead", "secondary", "feature", "image_led", "brief", "sidebar", "strip"
    composition: str = "secondary"
    # Photo treatment: "full_width", "side_by_side", "hero_with_companions", "collage_grid", "inset_portrait", "none"
    image_treatment: str = "none"
    # Adaptive layout intent: e.g. "lead_dominant", "feature_multicols", "brief_stack", "sidebar_panel", "bottom_strip"
    layout_intent: str = "standard"
    # Recommended column span: 2, 3, 4, or 6 (null = engine decides)
    columns_recommended: int | None = None
    # Art Director headline treatment: "standard", "reverse_strap", "highlight_panel", "accent"
    headline_treatment: str = "standard"


class PageSpaceReport(BaseModel):
    page: int
    used_area_percentage: float = 100.0
    remaining_percentage: float = 0.0
    status: str = "balanced"  # "balanced" | "underfilled" | "congested"
    unfilled_columns: int = 0


class SpaceDecisionOption(BaseModel):
    id: str
    label: str
    description: str


class EditionSpaceDecision(BaseModel):
    required: bool = False
    page: int = 1
    empty_percentage: float = 0.0
    message: str = ""
    suggested_action: str = "expand_images"  # "compact_pages" | "expand_images" | "add_news" | "keep_compact"
    options: list[SpaceDecisionOption] = []


class PagePlan(BaseModel):
    lead_id: str
    stories: list[StoryPlan]
    # The stories the AI put on the front page, the lead first; empty = the app decides.
    front: list[str] = []
    # How the lead is arranged: classic, photo_top, photo_first, photo_side or columns.
    layout: str | None = None
    # Day edition mode: "lead_dominant", "image_led" or "balanced"
    edition_mode: str = "lead_dominant"
    intent_notes: list[str] = []
    page_space_reports: list[PageSpaceReport] = []
    space_decision: EditionSpaceDecision | None = None
    model: str
    # The layout template that fits best (from the reference papers), if any were learned.
    template: dict | None = None
    learned: bool = False


class FeedbackIn(BaseModel):
    """A correction the editor made in the app — learned like an example from the folders."""

    text: str = Field(min_length=1, max_length=50_000)
    category: str | None = None
    previous_category: str | None = None
    headline: str | None = Field(None, max_length=300)
    importance: int | None = Field(None, ge=1, le=10)


class ReviewRequest(BaseModel):
    model: str = "auto"
    image: str = Field(max_length=20_000_000, description="Page screenshot, base64")
    mime: Literal["image/png", "image/jpeg", "image/webp"] = "image/png"
    notes: str = Field("", max_length=2_000)
    # The page as the layout engine measured it: stories, their boxes and empty areas, in words.
    page: str = Field("", max_length=30_000)


class ReviewFixes(BaseModel):
    """Changes the layout engine can make itself when it designs the page again."""
    lead_id: str | None = None
    lead_layout: str | None = None
    drop_highlights: bool = False
    importance: dict[str, int] = {}
    headline: dict[str, str] = {}
    accent: dict[str, str] = {}
    # A caption that doesn't match its photo, rewritten; "" removes it.
    caption: dict[str, str] = {}


class Issue(BaseModel):
    kind: str
    message: str
    severity: Literal["low", "medium", "high"] = "medium"
    # Where on the page, as fractions of the page size: [x0, y0, x1, y1].
    box: list[float] | None = None


class Review(BaseModel):
    score: float
    issues: list[Issue]
    model: str
    fixes: ReviewFixes = ReviewFixes()


class KeyIn(BaseModel):
    key: str = Field(min_length=10, max_length=500)


class ModelPatch(BaseModel):
    model_id: str | None = Field(None, max_length=120)
    label: str | None = Field(None, max_length=60)
    hint: str | None = Field(None, max_length=160)
    enabled: bool | None = None
    sort: int | None = None
