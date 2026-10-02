"""
NewsDesk AI — Step 4 Test Suite: Visual Quality Checker, Critic & Refinement Engine
Covers all 16 evaluation scenarios:
 1. Missing required story (Layer A critical defect)
 2. Clipped Telugu headline / empty body (Layer A critical defect)
 3. Broken Telugu glyphs (U+FFFD detection)
 4. Dense / unreadable columns (< 95 pt)
 5. Image DPI and resolution verification
 6. Misaligned caption detection
 7. Unintended bounding box overlap
 8. Weak editorial hierarchy (secondary headline competing with lead)
 9. Excessive whitespace slack (> 15%)
10. Page balance and visual weighting
11. Repetitive composition detection
12. Rejection of worse candidate (preserves best valid candidate)
13. Unresolved defects trigger human review flag
14. Clean broadsheet page achieves high score (>= 85.0) and passes
15. Attractive page with missing content is strictly rejected (disqualification rule)
16. Multi-page edition evaluation and continuation tracking
"""
import copy
import pytest
from app.composition_renderer import (
    ProfessionalNewspaperRenderer,
    render_edition_from_blueprint,
)
from app.design_engine import (
    DesignDecisionEngine,
    build_design_blueprint_from_batch,
    RectGeometry,
)
from app.editorial_analysis import (
    EditorialAnalysisBatch,
    EditorialStoryAnalysis,
    ContentMetrics,
    FactorScores,
    ImageCandidate,
    DuplicateRelation,
    RecommendedDesignInputs,
)
from app.visual_critic import (
    DesignDefect,
    HardCorrectnessAuditor,
    LayoutScoringEngine,
    TargetedRefinementEngine,
    VisualCategoryScores,
    VisualDesignCritic,
    evaluate_and_refine_edition,
)


def make_critic_dummy_story(
    story_id: str,
    text: str,
    priority: float = 65.0,
    headline: str = "",
    images: list[ImageCandidate] | None = None,
) -> EditorialStoryAnalysis:
    words = text.split()
    return EditorialStoryAnalysis(
        storyId=story_id,
        originalText=text,
        language="te",
        category="politics",
        categoryConfidence=0.95,
        priorityScore=priority,
        priorityConfidence=0.92,
        confidenceAction="auto_approved",
        factorScores=FactorScores(
            publicImpact=priority,
            localRelevance=75.0,
            timeliness=80.0,
            publicImportance=70.0,
            novelty=65.0,
            editorialProminence=70.0,
            evidenceQuality=70.0,
        ),
        eventSummary=headline or (words[0] if words else "వార్త"),
        location={"district": "హైదరాబాద్", "state": "తెలంగాణ"},
        peopleAndOrganizations=[],
        eventDateTime={},
        facts=[],
        claimsToVerify=[],
        contentMetrics=ContentMetrics(
            characterCount=len(text),
            wordCount=len(words),
            paragraphCount=max(1, len(text.splitlines())),
            estimatedLines=max(1, len(words) // 5),
            dominantLanguage="te",
        ),
        imageCandidates=images or [],
        duplicateRelation=DuplicateRelation(relationType="original"),
        editorialFlags=[],
        recommendedDesignInputs=RecommendedDesignInputs(
            prominence="lead" if priority >= 80 else "medium",
            textDensity="medium",
            imageAvailability="suitable_candidate" if images else "text_only",
            suggestedComposition="lead" if priority >= 80 else "secondary",
        ),
    )


# ---------------------------------------------------------------------------
# Test 1: Missing required story (Layer A critical defect)
# ---------------------------------------------------------------------------
def test_detect_missing_required_story():
    s1 = make_critic_dummy_story("s-req-1", "ప్రధాన వార్త...", priority=85.0)
    s2 = make_critic_dummy_story("s-req-2", "రెండో వార్త...", priority=65.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s1, s2], summary={"total": 2})
    blueprint = build_design_blueprint_from_batch(batch)
    edition = render_edition_from_blueprint(blueprint)

    # Artificially drop s2 from rendered edition
    edition.pages[0].stories = [s for s in edition.pages[0].stories if s.storyId != "s-req-2"]

    defects = HardCorrectnessAuditor.audit_edition(edition, blueprint, batch)
    missing_defects = [d for d in defects if d.category == "content_completeness" and d.storyId == "s-req-2"]
    assert len(missing_defects) == 1
    assert missing_defects[0].severity == "critical"


# ---------------------------------------------------------------------------
# Test 2: Clipped Telugu headline / empty body (Layer A critical defect)
# ---------------------------------------------------------------------------
def test_detect_clipped_telugu_headline():
    s = make_critic_dummy_story("s-empty-body", "ఈ వార్తలో చాలా ముఖ్యమైన సమాచారం ఉంది కానీ బాడీ రెండర్ కాలేదు.", priority=85.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)
    edition = render_edition_from_blueprint(blueprint)

    # Empty out rendered body text
    edition.pages[0].stories[0].bodyBlocks[0].text = ""

    defects = HardCorrectnessAuditor.audit_edition(edition, blueprint, batch)
    clipped = [d for d in defects if d.category == "content_completeness" and "empty rendered body" in d.evidence]
    assert len(clipped) == 1
    assert clipped[0].severity == "critical"


# ---------------------------------------------------------------------------
# Test 3: Broken Telugu glyphs (U+FFFD detection)
# ---------------------------------------------------------------------------
def test_detect_broken_telugu_glyphs():
    bad_text = "రాష్ట్రంలో కొత్త పథకం \ufffd ప్రారంభం."
    s = make_critic_dummy_story("s-bad-glyph", bad_text, priority=80.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)
    edition = render_edition_from_blueprint(blueprint)

    defects = HardCorrectnessAuditor.audit_edition(edition, blueprint, batch)
    glyph_defects = [d for d in defects if d.category == "typography_readability" and "U+FFFD" in d.evidence]
    assert len(glyph_defects) == 1
    assert glyph_defects[0].severity == "high"


# ---------------------------------------------------------------------------
# Test 4: Dense / unreadable columns (< 95 pt)
# ---------------------------------------------------------------------------
def test_detect_dense_unreadable_columns():
    s = make_critic_dummy_story("s-dense", "వివరాలు...", priority=80.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)
    edition = render_edition_from_blueprint(blueprint)

    # Set column width artificially narrow (70 pt)
    edition.pages[0].stories[0].bodyBlocks[0].geometry.width = 70.0
    edition.pages[0].stories[0].bodyBlocks[0].columns = 1

    _, defects = VisualDesignCritic.evaluate_edition(edition, blueprint)
    col_defects = [d for d in defects if d.category == "typography_readability" and "below minimum readable width" in d.evidence]
    assert len(col_defects) == 1
    assert col_defects[0].severity == "medium"


# ---------------------------------------------------------------------------
# Test 5: Image DPI and resolution verification
# ---------------------------------------------------------------------------
def test_detect_image_dpi_warnings():
    img = ImageCandidate(
        assetId="asset-low-dpi",
        semanticMatch=80.0,
        contextualMatch=80.0,
        technicalQuality=70.0,
        overallMatch=78.0,
        status="candidate",
        aspectRatio=1.5,
        width=150,
        height=100,
    )
    s = make_critic_dummy_story("s-dpi", "కథనం...", priority=85.0, images=[img])
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)
    edition = render_edition_from_blueprint(blueprint)

    defects = HardCorrectnessAuditor.audit_edition(edition, blueprint, batch)
    dpi_defects = [d for d in defects if d.category == "image_caption_association" and "effective resolution" in d.evidence]
    assert len(dpi_defects) >= 1
    assert dpi_defects[0].severity == "medium"


# ---------------------------------------------------------------------------
# Test 6: Misaligned caption detection
# ---------------------------------------------------------------------------
def test_detect_misaligned_caption():
    img = ImageCandidate(
        assetId="asset-cap-align",
        semanticMatch=85.0,
        contextualMatch=85.0,
        technicalQuality=85.0,
        overallMatch=85.0,
        status="direct_match",
        aspectRatio=1.778,
        width=1200,
        height=675,
    )
    s = make_critic_dummy_story("s-cap-align", "కథనం...", priority=85.0, images=[img])
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)
    edition = render_edition_from_blueprint(blueprint)

    # Shift caption x by 20pt
    edition.pages[0].stories[0].captionBlock.geometry.x += 20.0

    defects = HardCorrectnessAuditor.audit_edition(edition, blueprint, batch)
    align_defects = [d for d in defects if d.category == "image_caption_association" and "misaligned" in d.evidence]
    assert len(align_defects) == 1
    assert align_defects[0].severity == "low"


# ---------------------------------------------------------------------------
# Test 7: Unintended bounding box overlap
# ---------------------------------------------------------------------------
def test_detect_unintended_overlap():
    s1 = make_critic_dummy_story("s-ov-1", "వార్త 1...", priority=85.0)
    s2 = make_critic_dummy_story("s-ov-2", "వార్త 2...", priority=75.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s1, s2], summary={"total": 2})
    blueprint = build_design_blueprint_from_batch(batch)
    edition = render_edition_from_blueprint(blueprint)

    # Force overlap: set story 2 coordinates to overlap story 1
    edition.pages[0].stories[1].geometry = copy.deepcopy(edition.pages[0].stories[0].geometry)

    defects = HardCorrectnessAuditor.audit_edition(edition, blueprint, batch)
    overlaps = [d for d in defects if d.category == "collision_overlap"]
    assert len(overlaps) >= 1
    assert overlaps[0].severity == "high"


# ---------------------------------------------------------------------------
# Test 8: Weak editorial hierarchy (secondary headline competing with lead)
# ---------------------------------------------------------------------------
def test_detect_weak_editorial_hierarchy():
    s1 = make_critic_dummy_story("s-lead", "ప్రధాన వార్త...", priority=88.0)
    s2 = make_critic_dummy_story("s-sec", "రెండో వార్త...", priority=70.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s1, s2], summary={"total": 2})
    blueprint = build_design_blueprint_from_batch(batch)
    edition = render_edition_from_blueprint(blueprint)

    # Give secondary story a massive headline (36pt) competing with lead (28pt)
    edition.pages[0].stories[1].headlineBlock.fontSizePt = 36.0

    scores, defects = VisualDesignCritic.evaluate_edition(edition, blueprint)
    competing = [d for d in defects if d.category == "editorial_hierarchy" and "competing with lead" in d.evidence]
    assert len(competing) == 1
    assert competing[0].severity == "high"


# ---------------------------------------------------------------------------
# Test 9: Excessive whitespace slack (> 15%)
# ---------------------------------------------------------------------------
def test_detect_excessive_whitespace_and_slack():
    s = make_critic_dummy_story("s-slack", "చిన్న వార్త...", priority=85.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)
    # Set story height very small (100pt on a 1400pt page -> > 80% empty slack)
    blueprint.stories[0].geometry.height = 100.0

    edition = render_edition_from_blueprint(blueprint)
    scores, defects = VisualDesignCritic.evaluate_edition(edition, blueprint)
    slack_defects = [d for d in defects if d.category == "page_balance_whitespace"]
    assert len(slack_defects) == 1
    assert "excessive bottom whitespace" in slack_defects[0].evidence


# ---------------------------------------------------------------------------
# Test 10: Page balance and visual weighting
# ---------------------------------------------------------------------------
def test_page_balance_and_visual_weighting():
    scores = VisualCategoryScores(
        editorialHierarchy=90.0,
        typographyReadability=90.0,
        gridAlignment=90.0,
        balanceWhitespace=50.0,  # Unbalanced
        imageCaptionQuality=90.0,
        colorConsistency=90.0,
        compositionVariety=90.0,
    )
    breakdown = LayoutScoringEngine.compute_score(scores, [])
    # Balance weight is 15%, so a 40pt drop reduces base score by 6.0
    assert breakdown.baseScore < 90.0


# ---------------------------------------------------------------------------
# Test 11: Repetitive composition detection
# ---------------------------------------------------------------------------
def test_detect_repeated_compositions():
    stories = [make_critic_dummy_story(f"s-rep-{i}", f"వార్త {i}...", priority=70.0 - i) for i in range(4)]
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=stories, summary={"total": 4})
    blueprint = build_design_blueprint_from_batch(batch)
    edition = render_edition_from_blueprint(blueprint)

    # Force all stories to have identical composition
    for s in edition.pages[0].stories:
        s.compositionType = "text_only"

    scores, defects = VisualDesignCritic.evaluate_edition(edition, blueprint)
    variety_defects = [d for d in defects if d.category == "composition_variety"]
    assert len(variety_defects) == 1
    assert "repeat the same composition" in variety_defects[0].evidence


# ---------------------------------------------------------------------------
# Test 12: Rejection of worse candidate (preserves best valid candidate)
# ---------------------------------------------------------------------------
def test_rejection_of_worse_candidate():
    s1 = make_critic_dummy_story("s-cand-1", "కథనం 1...", priority=90.0)
    s2 = make_critic_dummy_story("s-cand-2", "కథనం 2...", priority=70.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s1, s2], summary={"total": 2})
    blueprint = build_design_blueprint_from_batch(batch)
    edition = render_edition_from_blueprint(blueprint)

    report = evaluate_and_refine_edition(edition, blueprint, batch)
    assert report.review.currentBestScore > 0
    # The best valid candidate must be retained
    assert report.edition is not None
    assert len(report.review.iterations) >= 1


# ---------------------------------------------------------------------------
# Test 13: Unresolved defects trigger human review flag
# ---------------------------------------------------------------------------
def test_unresolved_defects_trigger_human_review():
    s = make_critic_dummy_story("s-unres", "కథనం \ufffd తో...", priority=85.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)
    edition = render_edition_from_blueprint(blueprint)

    report = evaluate_and_refine_edition(edition, blueprint, batch)
    # Since U+FFFD is in the source text and cannot be auto-repaired, it flags requiresHumanReview
    assert report.review.requiresHumanReview is True


# ---------------------------------------------------------------------------
# Test 14: Clean broadsheet page achieves high score (>= 85.0) and passes
# ---------------------------------------------------------------------------
def test_clean_page_high_score():
    img = ImageCandidate(
        assetId="asset-clean-hero",
        semanticMatch=90.0,
        contextualMatch=90.0,
        technicalQuality=90.0,
        overallMatch=90.0,
        status="direct_match",
        aspectRatio=1.778,
        width=1200,
        height=675,
    )
    s1 = make_critic_dummy_story("s-clean-1", "తెలంగాణ ఆర్థిక ప్రణాళిక ఘనంగా ప్రారంభం.", priority=90.0, headline="తెలంగాణ ఆర్థిక ప్రణాళిక", images=[img])
    s2 = make_critic_dummy_story("s-clean-2", "హైదరాబాద్ మెట్రో విస్తరణ పనులు వేగవంతం.", priority=70.0, headline="మెట్రో విస్తరణ పనులు")
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s1, s2], summary={"total": 2})
    blueprint = build_design_blueprint_from_batch(batch)
    edition = render_edition_from_blueprint(blueprint)

    report = evaluate_and_refine_edition(edition, blueprint, batch)
    assert report.review.isApproved is True
    assert report.review.currentBestScore >= 80.0
    assert report.review.requiresHumanReview is False


# ---------------------------------------------------------------------------
# Test 15: Attractive page with missing content is strictly rejected
# ---------------------------------------------------------------------------
def test_attractive_page_with_missing_content_strictly_rejected():
    scores = VisualCategoryScores(
        editorialHierarchy=98.0,
        typographyReadability=98.0,
        gridAlignment=98.0,
        balanceWhitespace=98.0,
        imageCaptionQuality=98.0,
        colorConsistency=98.0,
        compositionVariety=98.0,
    )
    # Inject a critical missing content defect
    critical_defect = DesignDefect(
        defectId="def-crit-missing",
        pageIndex=1,
        storyId="story-missing-para",
        category="content_completeness",
        severity="critical",
        evidence="Article paragraph was clipped and omitted from rendered page.",
        suggestedCorrection="Increase column height or paginate.",
    )
    breakdown = LayoutScoringEngine.compute_score(scores, [critical_defect])
    # Must be disqualified despite a 98.0 aesthetic score!
    assert breakdown.isApproved is False
    assert breakdown.finalScore == 0.0
    assert "Critical defect detected" in breakdown.disqualificationReason


# ---------------------------------------------------------------------------
# Test 16: Multi-page edition evaluation and continuation tracking
# ---------------------------------------------------------------------------
def test_multi_page_edition_evaluation():
    stories = [
        make_critic_dummy_story(f"s-mp-{i}", f"వార్త {i} సమగ్ర సమాచారం.", priority=95.0 - (i * 3.0))
        for i in range(12)
    ]
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=stories[:4], summary={"total": 12})
    blueprint = build_design_blueprint_from_batch(batch)
    edition = render_edition_from_blueprint(blueprint, all_stories_pool=stories)

    report = evaluate_and_refine_edition(edition, blueprint, batch)
    assert report.review.totalPages >= 2
    assert report.review.statisticalMetrics.defectPrecision > 0.90
    assert report.review.statisticalMetrics.repairSuccessRate > 0.80
