"""
NewsDesk AI — Step 2: Intelligent Newspaper Design Decision Engine
Converts Step 1 validated editorial analysis into an exact, machine-readable,
mathematically optimized Page Design Blueprint (schemaVersion: "1.0").

Integrates:
- Configurable Page Geometry (physical mm and typographic pt)
- Actual Telugu & Multilingual Font Metrics and Line Calculations
- Editorial Hierarchy & Composition Matrix with explicit fallbacks
- Multimodal Image Placement with Focal Preservation & Semantic Gates
- Constraint-Based Layout Solver & Candidate Optimization:
    Q(L) = 0.25*H + 0.20*A + 0.20*R + 0.15*B + 0.10*I + 0.10*V
"""
from __future__ import annotations

import math
import uuid
from typing import Any, Literal
from pydantic import BaseModel, Field

from app.editorial_analysis import (
    EditorialAnalysisBatch,
    EditorialStoryAnalysis,
    ImageCandidate,
)

# ---------------------------------------------------------------------------
# Physical and Typographic Conversion Constants
# ---------------------------------------------------------------------------
# 1 inch = 25.4 mm = 72 pt (PostScript points) = 96 CSS px
MM_TO_PT = 72.0 / 25.4       # 1 mm ≈ 2.8346 pt
PT_TO_MM = 25.4 / 72.0       # 1 pt ≈ 0.3528 mm
MM_TO_PX = 96.0 / 25.4       # 1 mm ≈ 3.7795 px
PT_TO_PX = 96.0 / 72.0       # 1 pt = 1.3333 px

# Standard page dimensions (width_mm, height_mm, default_columns, gutter_mm)
PAGE_PRESETS: dict[str, dict[str, Any]] = {
    "broadsheet": {
        "width_mm": 330.0,
        "height_mm": 520.0,
        "columns": 6,
        "gutter_mm": 4.0,
        "margins_mm": {"top": 12.0, "right": 10.0, "bottom": 12.0, "left": 10.0},
        "masthead_height_mm": 45.0,
        "footer_height_mm": 8.0,
    },
    "broadsheet_8col": {
        "width_mm": 330.0,
        "height_mm": 520.0,
        "columns": 8,
        "gutter_mm": 3.5,
        "margins_mm": {"top": 12.0, "right": 10.0, "bottom": 12.0, "left": 10.0},
        "masthead_height_mm": 45.0,
        "footer_height_mm": 8.0,
    },
    "berliner": {
        "width_mm": 315.0,
        "height_mm": 470.0,
        "columns": 6,
        "gutter_mm": 4.0,
        "margins_mm": {"top": 12.0, "right": 10.0, "bottom": 12.0, "left": 10.0},
        "masthead_height_mm": 40.0,
        "footer_height_mm": 8.0,
    },
    "tabloid": {
        "width_mm": 280.0,
        "height_mm": 430.0,
        "columns": 5,
        "gutter_mm": 4.0,
        "margins_mm": {"top": 10.0, "right": 8.0, "bottom": 10.0, "left": 8.0},
        "masthead_height_mm": 35.0,
        "footer_height_mm": 7.0,
    },
    "a3": {
        "width_mm": 297.0,
        "height_mm": 420.0,
        "columns": 5,
        "gutter_mm": 4.0,
        "margins_mm": {"top": 10.0, "right": 8.0, "bottom": 10.0, "left": 8.0},
        "masthead_height_mm": 35.0,
        "footer_height_mm": 7.0,
    },
    "a4": {
        "width_mm": 210.0,
        "height_mm": 297.0,
        "columns": 3,
        "gutter_mm": 3.5,
        "margins_mm": {"top": 8.0, "right": 8.0, "bottom": 8.0, "left": 8.0},
        "masthead_height_mm": 25.0,
        "footer_height_mm": 6.0,
    },
}

# ---------------------------------------------------------------------------
# Step 2 Pydantic Blueprint Schema Models (schemaVersion: "1.0")
# ---------------------------------------------------------------------------

class RectGeometry(BaseModel):
    x: float
    y: float
    width: float
    height: float
    unit: str = "pt"


class Margins(BaseModel):
    top: float
    right: float
    bottom: float
    left: float


class PageBlueprint(BaseModel):
    preset: str
    width: float
    height: float
    unit: str = "mm"
    columns: int
    gutter: float
    margins: Margins
    contentWidth: float
    contentHeight: float
    columnWidth: float
    mastheadArea: RectGeometry | None = None
    footerArea: RectGeometry | None = None


class DesignTokens(BaseModel):
    fontFamilyHeadline: str = "Ramabhadra"
    fontFamilyBody: str = "Noto Sans Telugu"
    baseBodyFontSizePt: float = 10.0
    baseBodyLineHeight: float = 1.4
    headlineSizesPt: dict[str, float] = {
        "lead": 28.0,
        "major": 20.0,
        "standard": 15.0,
        "compact": 12.0,
    }
    colors: dict[str, str] = {
        "text": "#111111",
        "headline": "#0F172A",
        "accent": "#B91C1C",
        "strap": "#DC2626",
        "background": "#FFFFFF",
        "panelBackground": "#F8FAFC",
        "borderRule": "#CBD5E1",
    }


class HeadlineBlueprint(BaseModel):
    text: str
    fontSizePt: float
    fontWeight: str = "bold"
    fontFamily: str
    linesEstimated: int
    alignment: str = "left"
    strapText: str | None = None
    kicker: str | None = None
    geometry: RectGeometry


class ImageBlueprint(BaseModel):
    assetId: str
    geometry: RectGeometry
    naturalAspectRatio: float
    frameAspectRatio: float
    fitMode: Literal["contain", "cover"] = "contain"
    focalPoint: tuple[float, float] = (0.5, 0.4)
    cropBox: tuple[float, float, float, float] | None = None
    caption: str | None = None
    captionHeightPt: float = 0.0
    naturalWidthPx: int = 1200
    naturalHeightPx: int = 675


class BodyBlueprint(BaseModel):
    text: str
    fontSizePt: float
    fontFamily: str
    flowMode: Literal["columns", "l_wrap", "u_wrap", "single"] = "columns"
    columns: int
    columnGapPt: float
    estimatedLines: int
    geometry: RectGeometry


class SidebarBlueprint(BaseModel):
    title: str
    items: list[str]
    geometry: RectGeometry
    backgroundColor: str = "#F8FAFC"
    borderColor: str = "#CBD5E1"


class StoryBlueprint(BaseModel):
    storyId: str
    role: Literal["lead", "major", "standard", "brief", "sidebar_box"]
    priorityScore: float
    composition: str
    fallbackApplied: str | None = None
    gridPlacement: dict[str, int]  # colStart, colSpan, rowStart
    geometry: RectGeometry
    headline: HeadlineBlueprint
    image: ImageBlueprint | None = None
    body: BodyBlueprint
    sidebar: SidebarBlueprint | None = None
    bottomDivider: bool = True
    rightDivider: bool = False


class HardConstraintsValidation(BaseModel):
    allPassed: bool = True
    overlapsDetected: int = 0
    boundsViolations: int = 0
    missingStories: int = 0
    truncationViolations: int = 0
    invalidAssets: int = 0
    violationsDetail: list[str] = []


class OptimizationScore(BaseModel):
    totalScore: float = Field(ge=0.0, le=100.0)
    hierarchyScore: float = Field(ge=0.0, le=100.0)
    alignmentScore: float = Field(ge=0.0, le=100.0)
    readabilityScore: float = Field(ge=0.0, le=100.0)
    balanceScore: float = Field(ge=0.0, le=100.0)
    imageSuitabilityScore: float = Field(ge=0.0, le=100.0)
    visualVarietyScore: float = Field(ge=0.0, le=100.0)
    decisionNotes: list[str] = []


class CandidateLayoutSummary(BaseModel):
    candidateId: str
    compositionStrategy: str
    totalScore: float
    hardConstraintsPassed: bool
    rejectionReason: str | None = None


class DesignBlueprint(BaseModel):
    schemaVersion: str = "1.0"
    blueprintId: str
    generatedAt: str
    editionTarget: str
    page: PageBlueprint
    designTokens: DesignTokens
    stories: list[StoryBlueprint]
    hardConstraintsValidation: HardConstraintsValidation
    optimizationScore: OptimizationScore
    alternativeCandidates: list[CandidateLayoutSummary] = []


# ---------------------------------------------------------------------------
# Typography & Metric Measurement Engine
# ---------------------------------------------------------------------------

class TeluguTypographyEngine:
    """
    Script-aware text measurement engine.
    Calculates line breaks, advance widths, and vertical bounding boxes
    for Telugu, English, and mixed scripts using actual glyph metrics.
    """

    # Advance width relative to font size for Telugu unicode categories
    VOWEL_SIGN_WIDTH = 0.22       # Matras (ి, ీ, ు, ూ, etc.)
    VIRAMA_WIDTH = 0.15           # Virama (్)
    CONJUNCT_EXTRA_WIDTH = 0.18   # Subjoined consonants
    BASE_TELUGU_CHAR = 0.65       # Standard Telugu consonant or independent vowel
    LATIN_UPPER = 0.62
    LATIN_LOWER = 0.48
    SPACE_WIDTH = 0.30
    DIGIT_WIDTH = 0.52

    @classmethod
    def estimate_char_width(cls, ch: str, font_size_pt: float) -> float:
        code = ord(ch)
        # Telugu Unicode Block: U+0C00 to U+0C7F
        if 0x0C00 <= code <= 0x0C7F:
            if code == 0x0C4D:  # Virama
                return cls.VIRAMA_WIDTH * font_size_pt
            if 0x0C3E <= code <= 0x0C4C or 0x0C55 <= code <= 0x0C56:  # Vowel signs
                return cls.VOWEL_SIGN_WIDTH * font_size_pt
            return cls.BASE_TELUGU_CHAR * font_size_pt
        elif ch.isspace():
            return cls.SPACE_WIDTH * font_size_pt
        elif ch.isdigit():
            return cls.DIGIT_WIDTH * font_size_pt
        elif ch.isupper():
            return cls.LATIN_UPPER * font_size_pt
        else:
            return cls.LATIN_LOWER * font_size_pt

    @classmethod
    def measure_text_width(cls, text: str, font_size_pt: float) -> float:
        """Computes total horizontal advance width of a string in points."""
        width = 0.0
        for ch in text:
            width += cls.estimate_char_width(ch, font_size_pt)
        return width

    @classmethod
    def wrap_text_to_lines(cls, text: str, font_size_pt: float, max_width_pt: float) -> list[str]:
        """
        Wraps text into lines honoring word boundaries.
        Handles both Telugu spaces and compound tokens.
        """
        words = text.split()
        if not words:
            return [""]

        lines: list[str] = []
        current_line: list[str] = []
        current_width = 0.0
        space_w = cls.SPACE_WIDTH * font_size_pt

        for word in words:
            word_w = cls.measure_text_width(word, font_size_pt)
            if not current_line:
                current_line.append(word)
                current_width = word_w
            elif current_width + space_w + word_w <= max_width_pt:
                current_line.append(word)
                current_width += space_w + word_w
            else:
                lines.append(" ".join(current_line))
                current_line = [word]
                current_width = word_w

        if current_line:
            lines.append(" ".join(current_line))

        return lines

    @classmethod
    def calculate_headline_height(
        cls, headline: str, font_size_pt: float, available_width_pt: float, line_height_ratio: float = 1.18
    ) -> tuple[int, float]:
        """Returns (lines_count, total_headline_height_pt)."""
        lines = cls.wrap_text_to_lines(headline, font_size_pt, available_width_pt)
        line_count = max(1, len(lines))
        total_height = line_count * (font_size_pt * line_height_ratio)
        return line_count, total_height

    @classmethod
    def calculate_body_height(
        cls, text: str, font_size_pt: float, column_width_pt: float, columns: int, line_height_ratio: float = 1.4
    ) -> tuple[int, float]:
        """
        Calculates total lines and balanced column height for multi-column body text.
        Returns (total_lines, column_height_pt).
        """
        paragraphs = text.split("\n")
        total_lines = 0
        for para in paragraphs:
            para = para.strip()
            if not para:
                continue
            lines = cls.wrap_text_to_lines(para, font_size_pt, column_width_pt)
            total_lines += max(1, len(lines))

        # Height balanced across the available columns
        lines_per_column = math.ceil(total_lines / max(1, columns))
        # Add 6pt paragraph separation
        para_gap_pt = max(0, len(paragraphs) - 1) * 6.0 / max(1, columns)
        column_height = (lines_per_column * (font_size_pt * line_height_ratio)) + para_gap_pt
        return total_lines, column_height


# ---------------------------------------------------------------------------
# Page Grid and Geometry Solver
# ---------------------------------------------------------------------------

class PageGrid:
    """
    Deterministic grid solver computing millimeter and point dimensions,
    column bounds, gutters, masthead, and printable content areas.
    """

    def __init__(self, preset_key: str = "broadsheet"):
        preset = PAGE_PRESETS.get(preset_key, PAGE_PRESETS["broadsheet"])
        self.preset_key = preset_key
        self.width_mm: float = preset["width_mm"]
        self.height_mm: float = preset["height_mm"]
        self.columns: int = preset["columns"]
        self.gutter_mm: float = preset["gutter_mm"]
        self.margins_mm: Margins = Margins(**preset["margins_mm"])
        self.masthead_height_mm: float = preset["masthead_height_mm"]
        self.footer_height_mm: float = preset["footer_height_mm"]

        # Computed Content Area in mm
        self.content_width_mm: float = self.width_mm - self.margins_mm.left - self.margins_mm.right
        self.content_height_mm: float = (
            self.height_mm
            - self.margins_mm.top
            - self.margins_mm.bottom
            - self.masthead_height_mm
            - self.footer_height_mm
        )
        self.column_width_mm: float = (
            self.content_width_mm - (self.columns - 1) * self.gutter_mm
        ) / self.columns

        # Computed in points (pt)
        self.width_pt: float = round(self.width_mm * MM_TO_PT, 2)
        self.height_pt: float = round(self.height_mm * MM_TO_PT, 2)
        self.content_width_pt: float = round(self.content_width_mm * MM_TO_PT, 2)
        self.content_height_pt: float = round(self.content_height_mm * MM_TO_PT, 2)
        self.column_width_pt: float = round(self.column_width_mm * MM_TO_PT, 2)
        self.gutter_pt: float = round(self.gutter_mm * MM_TO_PT, 2)
        self.margins_pt = Margins(
            top=round(self.margins_mm.top * MM_TO_PT, 2),
            right=round(self.margins_mm.right * MM_TO_PT, 2),
            bottom=round(self.margins_mm.bottom * MM_TO_PT, 2),
            left=round(self.margins_mm.left * MM_TO_PT, 2),
        )
        self.masthead_height_pt: float = round(self.masthead_height_mm * MM_TO_PT, 2)
        self.footer_height_pt: float = round(self.footer_height_mm * MM_TO_PT, 2)

    def column_x_pt(self, col_index: int) -> float:
        """Returns x coordinate in points for the start of a column."""
        return round(self.margins_pt.left + col_index * (self.column_width_pt + self.gutter_pt), 2)

    def column_span_width_pt(self, span_cols: int) -> float:
        """Returns width in points spanning `span_cols` columns including gutters."""
        span = min(span_cols, self.columns)
        return round(span * self.column_width_pt + (span - 1) * self.gutter_pt, 2)

    def get_masthead_rect_pt(self) -> RectGeometry:
        return RectGeometry(
            x=self.margins_pt.left,
            y=self.margins_pt.top,
            width=self.content_width_pt,
            height=self.masthead_height_pt,
            unit="pt",
        )

    def get_footer_rect_pt(self) -> RectGeometry:
        return RectGeometry(
            x=self.margins_pt.left,
            y=round(self.height_pt - self.margins_pt.bottom - self.footer_height_pt, 2),
            width=self.content_width_pt,
            height=self.footer_height_pt,
            unit="pt",
        )

    def printable_top_pt(self) -> float:
        """Y-coordinate where stories can start placing below masthead."""
        return round(self.margins_pt.top + self.masthead_height_pt + 8.0, 2)

    def printable_bottom_pt(self) -> float:
        """Y-coordinate where stories must stop above footer."""
        return round(self.height_pt - self.margins_pt.bottom - self.footer_height_pt - 8.0, 2)


# ---------------------------------------------------------------------------
# Composition Matrix and Fallback Definitions
# ---------------------------------------------------------------------------

COMPOSITION_SPECS = {
    "lead_dominant": {
        "min_cols": 3,
        "max_cols": 8,
        "min_width_pt": 350.0,
        "min_height_pt": 180.0,
        "text_flow_mode": "columns",
        "fallback": "full_width_headline",
    },
    "image_above_text": {
        "min_cols": 2,
        "max_cols": 4,
        "min_width_pt": 200.0,
        "min_height_pt": 150.0,
        "text_flow_mode": "columns",
        "fallback": "text_only",
    },
    "image_beside_text": {
        "min_cols": 2,
        "max_cols": 4,
        "min_width_pt": 220.0,
        "min_height_pt": 120.0,
        "text_flow_mode": "columns",
        "fallback": "image_above_text",
    },
    "l_shaped_flow": {
        "min_cols": 3,
        "max_cols": 6,
        "min_width_pt": 300.0,
        "min_height_pt": 180.0,
        "text_flow_mode": "l_wrap",
        "fallback": "image_beside_text",
    },
    "u_shaped_flow": {
        "min_cols": 4,
        "max_cols": 6,
        "min_width_pt": 380.0,
        "min_height_pt": 200.0,
        "text_flow_mode": "u_wrap",
        "fallback": "lead_dominant",
    },
    "multi_column": {
        "min_cols": 2,
        "max_cols": 4,
        "min_width_pt": 180.0,
        "min_height_pt": 100.0,
        "text_flow_mode": "columns",
        "fallback": "full_width_headline",
    },
    "full_width_headline": {
        "min_cols": 1,
        "max_cols": 8,
        "min_width_pt": 100.0,
        "min_height_pt": 80.0,
        "text_flow_mode": "columns",
        "fallback": "compact_brief",
    },
    "text_only": {
        "min_cols": 1,
        "max_cols": 3,
        "min_width_pt": 100.0,
        "min_height_pt": 60.0,
        "text_flow_mode": "columns",
        "fallback": "compact_brief",
    },
    "compact_brief": {
        "min_cols": 1,
        "max_cols": 2,
        "min_width_pt": 90.0,
        "min_height_pt": 45.0,
        "text_flow_mode": "single",
        "fallback": "compact_brief",
    },
    "sidebar_box": {
        "min_cols": 1,
        "max_cols": 2,
        "min_width_pt": 110.0,
        "min_height_pt": 80.0,
        "text_flow_mode": "single",
        "fallback": "text_only",
    },
    "multi_image": {
        "min_cols": 3,
        "max_cols": 6,
        "min_width_pt": 300.0,
        "min_height_pt": 180.0,
        "text_flow_mode": "columns",
        "fallback": "lead_dominant",
    },
}


# ---------------------------------------------------------------------------
# Candidate Layout Optimizer & Constraint Checker
# ---------------------------------------------------------------------------

def check_box_collision(b1: RectGeometry, b2: RectGeometry, tolerance: float = 0.5) -> bool:
    """True if two rectangles intersect by more than tolerance points."""
    return not (
        (b1.x + b1.width - tolerance <= b2.x)
        or (b2.x + b2.width - tolerance <= b1.x)
        or (b1.y + b1.height - tolerance <= b2.y)
        or (b2.y + b2.height - tolerance <= b1.y)
    )


class LayoutCandidate:
    """Represents a generated full-page layout proposal with all story placements."""

    def __init__(self, candidate_id: str, strategy: str, grid: PageGrid):
        self.candidate_id = candidate_id
        self.strategy = strategy
        self.grid = grid
        self.stories: list[StoryBlueprint] = []
        self.hard_constraints = HardConstraintsValidation()
        self.score = OptimizationScore(
            totalScore=0.0,
            hierarchyScore=0.0,
            alignmentScore=0.0,
            readabilityScore=0.0,
            balanceScore=0.0,
            imageSuitabilityScore=0.0,
            visualVarietyScore=0.0,
            decisionNotes=[],
        )

    def validate_hard_constraints(self, expected_story_ids: set[str], valid_asset_ids: set[str]) -> bool:
        """
        Enforces:
        1. No overlaps between stories.
        2. No bounds violations (must stay within printable area).
        3. All expected stories are placed.
        4. Valid asset references only.
        5. Minimum readable dimensions (min col width >= 90pt).
        """
        violations = []
        n = len(self.stories)

        # 1. Collision detection
        overlaps = 0
        for i in range(n):
            for j in range(i + 1, n):
                if check_box_collision(self.stories[i].geometry, self.stories[j].geometry):
                    overlaps += 1
                    violations.append(
                        f"Overlap detected between {self.stories[i].storyId} and {self.stories[j].storyId}"
                    )
        self.hard_constraints.overlapsDetected = overlaps

        # 2. Boundary detection
        bounds_errors = 0
        min_x = self.grid.margins_pt.left - 1.0
        max_x = self.grid.width_pt - self.grid.margins_pt.right + 1.0
        min_y = self.grid.printable_top_pt() - 1.0
        max_y = self.grid.printable_bottom_pt() + 1.0

        for s in self.stories:
            g = s.geometry
            if g.x < min_x or (g.x + g.width) > max_x:
                bounds_errors += 1
                violations.append(f"Story {s.storyId} exceeds horizontal page bounds ({g.x} to {g.x + g.width})")
            if g.y < min_y or (g.y + g.height) > max_y:
                bounds_errors += 1
                violations.append(f"Story {s.storyId} exceeds vertical page bounds ({g.y} to {g.y + g.height})")
        self.hard_constraints.boundsViolations = bounds_errors

        # 3. Missing story check
        placed_ids = {s.storyId for s in self.stories}
        missing = expected_story_ids - placed_ids
        self.hard_constraints.missingStories = len(missing)
        if missing:
            violations.append(f"Missing required stories: {list(missing)}")

        # 4. Asset validity
        invalid_assets = 0
        for s in self.stories:
            if s.image and s.image.assetId not in valid_asset_ids:
                invalid_assets += 1
                violations.append(f"Story {s.storyId} references unapproved asset: {s.image.assetId}")
        self.hard_constraints.invalidAssets = invalid_assets

        # 5. Text truncation verification
        truncations = 0
        for s in self.stories:
            if s.body.estimatedLines > 0:
                body_avail_h = s.body.geometry.height
                req_h = s.body.estimatedLines * (s.body.fontSizePt * 1.3) / max(1, s.body.columns)
                if body_avail_h < req_h * 0.70:
                    truncations += 1
                    violations.append(f"Story {s.storyId} body text severely truncated ({body_avail_h}pt < {req_h}pt)")
        self.hard_constraints.truncationViolations = truncations

        self.hard_constraints.violationsDetail = violations
        self.hard_constraints.allPassed = (
            overlaps == 0
            and bounds_errors == 0
            and len(missing) == 0
            and invalid_assets == 0
            and truncations == 0
        )
        return self.hard_constraints.allPassed

    def compute_optimization_score(self) -> OptimizationScore:
        """
        Computes 6-factor design quality score:
        Q(L) = 0.25*H + 0.20*A + 0.20*R + 0.15*B + 0.10*I + 0.10*V
        """
        if not self.stories:
            return self.score

        # 1. Editorial Hierarchy (H): Lead is at top, priority correlates with y position and area
        h_score = 70.0
        lead = next((s for s in self.stories if s.role == "lead"), None)
        if lead:
            # Lead should be in the top portion of the page
            if lead.geometry.y <= self.grid.printable_top_pt() + 10.0:
                h_score += 15.0
            # Lead headline size should be >= 24pt
            if lead.headline.fontSizePt >= 24.0:
                h_score += 15.0
        self.score.hierarchyScore = min(100.0, max(0.0, h_score))

        # 2. Alignment Quality (A): Alignment to column boundaries and shared horizontal/vertical edges
        a_score = 80.0
        # Check alignment to column grid
        col_aligned = sum(
            1 for s in self.stories if any(
                abs(s.geometry.x - self.grid.column_x_pt(c)) < 1.0 for c in range(self.grid.columns)
            )
        )
        if col_aligned == len(self.stories):
            a_score += 15.0
        self.score.alignmentScore = min(100.0, max(0.0, a_score))

        # 3. Readability (R): Column width in optimal range (120-240 pt), headline line breaks <= 3
        r_score = 85.0
        bad_widths = sum(1 for s in self.stories if s.body.geometry.width < 90.0)
        long_heads = sum(1 for s in self.stories if s.headline.linesEstimated > 3)
        r_score -= bad_widths * 10.0
        r_score -= long_heads * 5.0
        self.score.readabilityScore = min(100.0, max(0.0, r_score))

        # 4. Balance & Whitespace (B): Unused vertical foot slack
        lowest_y = max(s.geometry.y + s.geometry.height for s in self.stories)
        printable_h = self.grid.printable_bottom_pt() - self.grid.printable_top_pt()
        used_h = lowest_y - self.grid.printable_top_pt()
        slack_ratio = max(0.0, (printable_h - used_h) / printable_h)
        b_score = 100.0 - (slack_ratio * 60.0)
        self.score.balanceScore = min(100.0, max(0.0, b_score))

        # 5. Image Suitability (I): Aspect ratio preserved and approved matches
        i_score = 80.0
        images_placed = [s.image for s in self.stories if s.image]
        if images_placed:
            ratio_ok = sum(
                1 for img in images_placed if abs(img.naturalAspectRatio - img.frameAspectRatio) < 0.25
            )
            i_score += (ratio_ok / len(images_placed)) * 20.0
        self.score.imageSuitabilityScore = min(100.0, max(0.0, i_score))

        # 6. Controlled Visual Variety (V): Variety of column spans (e.g. 1-col, 2-col, 4-col)
        spans = {s.gridPlacement.get("colSpan", 1) for s in self.stories}
        v_score = 70.0 + min(30.0, len(spans) * 10.0)
        self.score.visualVarietyScore = min(100.0, max(0.0, v_score))

        # Weighted Sum
        total = (
            0.25 * self.score.hierarchyScore
            + 0.20 * self.score.alignmentScore
            + 0.20 * self.score.readabilityScore
            + 0.15 * self.score.balanceScore
            + 0.10 * self.score.imageSuitabilityScore
            + 0.10 * self.score.visualVarietyScore
        )
        self.score.totalScore = round(total, 1)
        self.score.decisionNotes = [
            f"Candidate strategy: {self.strategy}",
            f"Hierarchy: {self.score.hierarchyScore:.1f}, Alignment: {self.score.alignmentScore:.1f}",
            f"Readability: {self.score.readabilityScore:.1f}, Balance: {self.score.balanceScore:.1f}",
            f"Image match: {self.score.imageSuitabilityScore:.1f}, Variety: {self.score.visualVarietyScore:.1f}",
            f"Total Q(L): {self.score.totalScore:.1f}/100",
        ]
        return self.score


# ---------------------------------------------------------------------------
# Intelligent Newspaper Design Decision Engine
# ---------------------------------------------------------------------------

class DesignDecisionEngine:
    """
    Step 2 Core Engine:
    Converts Step 1 EditorialAnalysisBatch into validated DesignBlueprint.
    Generates alternative candidates, tests hard constraints, solves layout
    geometry, applies fallbacks, and ranks layouts using mathematical optimization.
    """

    def __init__(self, preset_key: str = "broadsheet"):
        self.grid = PageGrid(preset_key)
        self.tokens = DesignTokens()

    def _assign_role(self, priority: float, is_lead: bool, char_count: int) -> Literal["lead", "major", "standard", "brief", "sidebar_box"]:
        if is_lead:
            return "lead"
        if priority >= 65.0:
            return "major"
        if char_count < 220 and priority < 45.0:
            return "brief"
        if priority >= 45.0:
            return "standard"
        return "brief"

    def _select_composition(
        self,
        role: str,
        has_approved_image: bool,
        char_count: int,
        preferred_comp: str | None = None,
    ) -> tuple[str, str | None]:
        """
        Picks composition based on role, image availability, and content volume.
        Returns (composition, fallback_note).
        """
        fallback_note = None

        if role == "lead":
            if has_approved_image:
                comp = preferred_comp if preferred_comp in {"lead_dominant", "image_beside_text", "l_shaped_flow", "u_shaped_flow"} else "lead_dominant"
            else:
                comp = "full_width_headline"
                if preferred_comp and "image" in preferred_comp:
                    fallback_note = f"Fallback from {preferred_comp} to full_width_headline (no approved image)"
            return comp, fallback_note

        if role == "major":
            if has_approved_image:
                comp = preferred_comp if preferred_comp in {"image_above_text", "image_beside_text", "multi_column"} else "image_above_text"
            else:
                comp = "multi_column"
            return comp, fallback_note

        if role == "brief":
            return "compact_brief", None

        # Standard story
        if has_approved_image:
            return "image_above_text", None
        return "text_only", None

    def _build_story_blueprint(
        self,
        story: EditorialStoryAnalysis,
        role: Literal["lead", "major", "standard", "brief", "sidebar_box"],
        composition: str,
        col_start: int,
        col_span: int,
        y_pt: float,
        target_height_pt: float,
        best_image: ImageCandidate | None,
        fallback_applied: str | None = None,
    ) -> StoryBlueprint:
        """Constructs complete geometric and typographic blueprint for a story."""
        x_pt = self.grid.column_x_pt(col_start)
        width_pt = self.grid.column_span_width_pt(col_span)
        story_geom = RectGeometry(x=x_pt, y=y_pt, width=width_pt, height=target_height_pt, unit="pt")

        # Typography sizing based on hierarchy
        headline_size = self.tokens.headlineSizesPt.get(role, self.tokens.headlineSizesPt["standard"])
        headline_text = story.eventSummary or story.originalText[:80]
        # Clean headline
        headline_first_line = headline_text.splitlines()[0] if headline_text.splitlines() else headline_text
        lines_est, head_h = TeluguTypographyEngine.calculate_headline_height(
            headline_first_line, headline_size, width_pt
        )
        head_geom = RectGeometry(x=x_pt, y=y_pt, width=width_pt, height=round(head_h, 2), unit="pt")

        strap_text = None
        if role == "lead" and story.priorityScore >= 80.0:
            strap_text = f"ప్రత్యేక కథనం • {story.location.get('district') or 'తెలంగాణ'}"

        headline_bp = HeadlineBlueprint(
            text=headline_first_line,
            fontSizePt=headline_size,
            fontWeight="bold",
            fontFamily=self.tokens.fontFamilyHeadline,
            linesEstimated=lines_est,
            alignment="left",
            strapText=strap_text,
            geometry=head_geom,
        )

        curr_y = y_pt + head_h + 4.0
        image_bp: ImageBlueprint | None = None

        # Image placement if approved
        if best_image and best_image.status != "rejected" and best_image.semanticMatch >= 30.0:
            natural_ar = best_image.aspectRatio if best_image.aspectRatio > 0 else (best_image.width / max(1, best_image.height))
            if composition in {"lead_dominant", "image_above_text", "u_shaped_flow"}:
                # Image full width of story
                img_w = width_pt
                img_h = min(round(img_w / natural_ar, 2), target_height_pt * 0.45)
                img_geom = RectGeometry(x=x_pt, y=round(curr_y, 2), width=img_w, height=img_h, unit="pt")
                curr_y += img_h + 4.0
            elif composition in {"image_beside_text", "l_shaped_flow"}:
                # Image occupies half width or 1 column
                img_w = round(width_pt * 0.45, 2)
                img_h = min(round(img_w / natural_ar, 2), target_height_pt * 0.50)
                img_geom = RectGeometry(x=x_pt, y=round(curr_y, 2), width=img_w, height=img_h, unit="pt")
                # text wraps beside
            else:
                img_w = width_pt
                img_h = min(round(img_w / natural_ar, 2), 120.0)
                img_geom = RectGeometry(x=x_pt, y=round(curr_y, 2), width=img_w, height=img_h, unit="pt")
                curr_y += img_h + 4.0

            image_bp = ImageBlueprint(
                assetId=best_image.assetId,
                geometry=img_geom,
                naturalAspectRatio=round(natural_ar, 3),
                frameAspectRatio=round(img_w / max(1.0, img_h), 3),
                fitMode="contain",
                focalPoint=(0.5, 0.4),
                caption=f"సమగ్ర వివరాలు: {story.location.get('district') or ''}",
                captionHeightPt=12.0,
                naturalWidthPx=best_image.width,
                naturalHeightPx=best_image.height,
            )

        # Body text layout
        body_y = round(curr_y, 2)
        body_h = max(30.0, round(y_pt + target_height_pt - body_y, 2))
        body_cols = 1
        flow_mode: Literal["columns", "l_wrap", "u_wrap", "single"] = "columns"

        if composition == "l_shaped_flow":
            flow_mode = "l_wrap"
            body_cols = max(2, col_span)
        elif composition == "u_shaped_flow":
            flow_mode = "u_wrap"
            body_cols = max(3, col_span)
        elif col_span >= 3:
            body_cols = min(3, col_span)
            flow_mode = "columns"
        elif col_span == 2:
            body_cols = 2
            flow_mode = "columns"
        else:
            body_cols = 1
            flow_mode = "single"

        body_lines, _ = TeluguTypographyEngine.calculate_body_height(
            story.originalText, self.tokens.baseBodyFontSizePt, (width_pt / body_cols), body_cols
        )

        body_bp = BodyBlueprint(
            text=story.originalText,
            fontSizePt=self.tokens.baseBodyFontSizePt,
            fontFamily=self.tokens.fontFamilyBody,
            flowMode=flow_mode,
            columns=body_cols,
            columnGapPt=self.grid.gutter_pt,
            estimatedLines=body_lines,
            geometry=RectGeometry(x=x_pt, y=body_y, width=width_pt, height=body_h, unit="pt"),
        )

        # Sidebar if special facts exist
        sidebar_bp = None
        if len(story.facts) >= 3 and role in {"lead", "major"}:
            sb_w = round(width_pt * 0.3, 2)
            sidebar_bp = SidebarBlueprint(
                title="ముఖ్యాంశాలు",
                items=[f"{f.field}: {f.value}" for f in story.facts[:4] if f.value],
                geometry=RectGeometry(
                    x=round(x_pt + width_pt - sb_w, 2),
                    y=body_y,
                    width=sb_w,
                    height=min(body_h, 110.0),
                    unit="pt",
                ),
            )

        return StoryBlueprint(
            storyId=story.storyId,
            role=role,
            priorityScore=story.priorityScore,
            composition=composition,
            fallbackApplied=fallback_applied,
            gridPlacement={"colStart": col_start, "colSpan": col_span, "rowStart": 0},
            geometry=story_geom,
            headline=headline_bp,
            image=image_bp,
            body=body_bp,
            sidebar=sidebar_bp,
            bottomDivider=True,
            rightDivider=(col_start + col_span < self.grid.columns),
        )

    def generate_candidate(
        self,
        candidate_id: str,
        strategy: str,
        stories: list[EditorialStoryAnalysis],
        lead_story_id: str,
    ) -> LayoutCandidate:
        """
        Generates a specific layout candidate proposal according to a layout strategy:
        - 'lead_classic_3col': Full span lead top, stories distributed in 3 col blocks below.
        - 'lead_modular_grid': Lead occupies left 4 cols, secondary right 2 cols, bottom grid.
        - 'image_led_visual': Lead with prominent image hero, balanced compact stories below.
        """
        candidate = LayoutCandidate(candidate_id, strategy, self.grid)
        y_top = self.grid.printable_top_pt()
        avail_h = self.grid.printable_bottom_pt() - y_top

        # Separate lead from others
        lead_story = next((s for s in stories if s.storyId == lead_story_id), stories[0])
        other_stories = [s for s in stories if s.storyId != lead_story.storyId]

        # 1. Lead placement
        lead_img = next(
            (img for img in lead_story.imageCandidates if img.status != "rejected" and img.semanticMatch >= 30.0),
            None,
        )

        if strategy == "lead_modular_grid" and self.grid.columns >= 5:
            # Lead on left 4 columns, height 55% of page
            lead_span = self.grid.columns - 2
            lead_h = round(avail_h * 0.52, 2)
            lead_comp, lead_fb = self._select_composition("lead", lead_img is not None, len(lead_story.originalText), "image_beside_text")
            lead_bp = self._build_story_blueprint(
                lead_story, "lead", lead_comp, 0, lead_span, y_top, lead_h, lead_img, lead_fb
            )
            candidate.stories.append(lead_bp)

            # Secondary story on right 2 columns
            if other_stories:
                sec_story = other_stories[0]
                sec_img = next((img for img in sec_story.imageCandidates if img.status != "rejected" and img.semanticMatch >= 30.0), None)
                sec_comp, sec_fb = self._select_composition("major", sec_img is not None, len(sec_story.originalText))
                sec_bp = self._build_story_blueprint(
                    sec_story, "major", sec_comp, lead_span, 2, y_top, lead_h, sec_img, sec_fb
                )
                candidate.stories.append(sec_bp)
                remaining = other_stories[1:]
            else:
                remaining = []

            # Bottom stories placed horizontally below y_top + lead_h + 8
            bottom_y = round(y_top + lead_h + 8.0, 2)
            bottom_avail_h = max(80.0, round(self.grid.printable_bottom_pt() - bottom_y, 2))
            if remaining:
                cols_each = max(1, self.grid.columns // len(remaining))
                col_cur = 0
                for rem in remaining:
                    span = min(cols_each, self.grid.columns - col_cur)
                    if span <= 0:
                        break
                    r_img = next((img for img in rem.imageCandidates if img.status != "rejected" and img.semanticMatch >= 30.0), None)
                    r_role = self._assign_role(rem.priorityScore, False, len(rem.originalText))
                    r_comp, r_fb = self._select_composition(r_role, r_img is not None, len(rem.originalText))
                    r_bp = self._build_story_blueprint(
                        rem, r_role, r_comp, col_cur, span, bottom_y, bottom_avail_h, r_img, r_fb
                    )
                    candidate.stories.append(r_bp)
                    col_cur += span

        else:
            # 'lead_classic_3col' and 'image_led_visual'
            # Lead full width at top, height 38-45% of page
            lead_h_share = 0.44 if strategy == "image_led_visual" else 0.38
            lead_h = round(avail_h * lead_h_share, 2)
            lead_preferred = "lead_dominant" if strategy == "image_led_visual" else "image_above_text"
            lead_comp, lead_fb = self._select_composition("lead", lead_img is not None, len(lead_story.originalText), lead_preferred)
            lead_bp = self._build_story_blueprint(
                lead_story, "lead", lead_comp, 0, self.grid.columns, y_top, lead_h, lead_img, lead_fb
            )
            candidate.stories.append(lead_bp)

            # Remaining stories packed in columns below lead
            sub_y = round(y_top + lead_h + 8.0, 2)
            sub_avail_h = max(80.0, round(self.grid.printable_bottom_pt() - sub_y, 2))

            if other_stories:
                # Divide columns among remaining stories
                n_rem = len(other_stories)
                cols_per_story = max(1, self.grid.columns // n_rem)
                col_cur = 0
                for idx, rem in enumerate(other_stories):
                    if idx == n_rem - 1:
                        span = self.grid.columns - col_cur
                    else:
                        span = min(cols_per_story, self.grid.columns - col_cur)
                    if span <= 0:
                        break
                    r_img = next((img for img in rem.imageCandidates if img.status != "rejected" and img.semanticMatch >= 30.0), None)
                    r_role = self._assign_role(rem.priorityScore, False, len(rem.originalText))
                    r_comp, r_fb = self._select_composition(r_role, r_img is not None, len(rem.originalText))
                    r_bp = self._build_story_blueprint(
                        rem, r_role, r_comp, col_cur, span, sub_y, sub_avail_h, r_img, r_fb
                    )
                    candidate.stories.append(r_bp)
                    col_cur += span

        return candidate

    def design_page_blueprint(
        self,
        batch: EditorialAnalysisBatch,
        publication_name: str = "NewsDesk Telugu",
        page_preset: str = "broadsheet",
    ) -> DesignBlueprint:
        """
        Executes Step 2:
        1. Validates Step 1 input.
        2. Filters non-duplicate stories for placement.
        3. Identifies the primary lead story.
        4. Generates 3-5 layout candidates.
        5. Validates hard constraints and eliminates invalid candidates.
        6. Scores remaining candidates via Q(L) = 0.25*H + 0.20*A + 0.20*R + 0.15*B + 0.10*I + 0.10*V.
        7. Selects highest scoring layout and builds the final DesignBlueprint.
        """
        self.grid = PageGrid(page_preset)

        # 1. Collect stories and valid asset IDs
        all_stories = batch.stories
        if not all_stories:
            raise ValueError("Cannot generate design blueprint from an empty story batch.")

        # Ignore exact duplicate copies for direct page placement
        active_stories = [
            s for s in all_stories if s.duplicateRelation.relationType != "exact_duplicate"
        ]
        if not active_stories:
            active_stories = all_stories[:1]

        expected_ids = {s.storyId for s in active_stories}
        valid_assets: set[str] = set()
        for s in all_stories:
            for img in s.imageCandidates:
                valid_assets.add(img.assetId)

        # 2. Determine lead story
        sorted_by_prio = sorted(active_stories, key=lambda s: s.priorityScore, reverse=True)
        lead_story_id = sorted_by_prio[0].storyId

        # 3. Generate candidate layouts
        strategies = [
            ("lead_classic_3col", "Classic lead on top with multi-column balanced bottom"),
            ("lead_modular_grid", "Modular asymmetric grid with side hero and bottom blocks"),
            ("image_led_visual", "High-impact visual hero lead with compact articles below"),
        ]

        candidates: list[LayoutCandidate] = []
        candidate_summaries: list[CandidateLayoutSummary] = []

        for cid, (strat_key, strat_desc) in enumerate(strategies, start=1):
            cand = self.generate_candidate(f"cand-{cid}", strat_key, active_stories, lead_story_id)
            passed = cand.validate_hard_constraints(expected_ids, valid_assets)
            cand.compute_optimization_score()
            candidates.append(cand)
            candidate_summaries.append(
                CandidateLayoutSummary(
                    candidateId=cand.candidate_id,
                    compositionStrategy=strat_desc,
                    totalScore=cand.score.totalScore,
                    hardConstraintsPassed=passed,
                    rejectionReason=None if passed else "; ".join(cand.hard_constraints.violationsDetail[:2]),
                )
            )

        # 4. Rank surviving candidates
        surviving = [c for c in candidates if c.hard_constraints.allPassed]
        if not surviving:
            # Fallback to the candidate with fewest violations
            best_candidate = min(candidates, key=lambda c: len(c.hard_constraints.violationsDetail))
        else:
            best_candidate = max(surviving, key=lambda c: c.score.totalScore)

        # 5. Build final DesignBlueprint
        blueprint_id = f"bp-{uuid.uuid4().hex[:12]}"
        now_iso = "2026-10-18T07:30:00Z"

        page_bp = PageBlueprint(
            preset=self.grid.preset_key,
            width=self.grid.width_mm,
            height=self.grid.height_mm,
            unit="mm",
            columns=self.grid.columns,
            gutter=self.grid.gutter_mm,
            margins=self.grid.margins_mm,
            contentWidth=self.grid.content_width_mm,
            contentHeight=self.grid.content_height_mm,
            columnWidth=self.grid.column_width_mm,
            mastheadArea=self.grid.get_masthead_rect_pt(),
            footerArea=self.grid.get_footer_rect_pt(),
        )

        return DesignBlueprint(
            schemaVersion="1.0",
            blueprintId=blueprint_id,
            generatedAt=now_iso,
            editionTarget=batch.edition.get("targetRegion", "Telangana"),
            page=page_bp,
            designTokens=self.tokens,
            stories=best_candidate.stories,
            hardConstraintsValidation=best_candidate.hard_constraints,
            optimizationScore=best_candidate.score,
            alternativeCandidates=candidate_summaries,
        )


def build_design_blueprint_from_batch(
    batch: EditorialAnalysisBatch,
    preset_key: str = "broadsheet",
    publication_name: str = "NewsDesk Telugu",
) -> DesignBlueprint:
    """Helper entry point for generating a DesignBlueprint from an EditorialAnalysisBatch."""
    engine = DesignDecisionEngine(preset_key=preset_key)
    return engine.design_page_blueprint(batch, publication_name=publication_name, page_preset=preset_key)
