"""
NewsDesk AI — Step 2 Test Suite: Intelligent Newspaper Design Decision Engine
Covers all 14 evaluation scenarios:
 1. Normal Telugu newspaper page (lead, major, standard on 6-col broadsheet)
 2. Mixed Telugu-English headlines
 3. Long and short articles together
 4. High-priority story with no suitable image (text-only fallback)
 5. High-quality but unrelated image rejected (S_ij < 30.0)
 6. Long headline multi-line wrapping without clipping
 7. Composition overflow and fallback behavior
 8. L-shaped and U-shaped text flow modes
 9. Missing or invalid asset IDs handled / flagged
10. Duplicate stories and follow-up handling
11. Different page sizes and column configurations (Broadsheet, Tabloid, Berliner, A4)
12. Full page with crowded content
13. Layout whitespace and balance optimization score
14. Blueprint schema validation and renderer contract (schemaVersion 1.0)
"""
import json
import pytest
from app.design_engine import (
    DesignDecisionEngine,
    DesignBlueprint,
    PageGrid,
    TeluguTypographyEngine,
    build_design_blueprint_from_batch,
    check_box_collision,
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
    analyze_news_batch,
)


def make_dummy_story(
    story_id: str,
    text: str,
    priority: float = 60.0,
    headline: str = "",
    images: list[ImageCandidate] | None = None,
    duplicate_type: str = "original",
) -> EditorialStoryAnalysis:
    words = text.split()
    return EditorialStoryAnalysis(
        storyId=story_id,
        originalText=text,
        language="te",
        category="politics",
        categoryConfidence=0.92,
        priorityScore=priority,
        priorityConfidence=0.90,
        confidenceAction="auto_approved",
        factorScores=FactorScores(
            publicImpact=priority,
            localRelevance=75.0,
            timeliness=80.0,
            publicImportance=70.0,
            novelty=60.0,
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
        duplicateRelation=DuplicateRelation(relationType=duplicate_type),
        editorialFlags=[],
        recommendedDesignInputs=RecommendedDesignInputs(
            prominence="lead" if priority >= 80 else "medium",
            textDensity="medium",
            imageAvailability="suitable_candidate" if images else "text_only",
            suggestedComposition="lead" if priority >= 80 else "secondary",
        ),
    )


# ---------------------------------------------------------------------------
# Test 1: Normal Telugu newspaper page (lead, major, standard on 6-col broadsheet)
# ---------------------------------------------------------------------------
def test_normal_telugu_newspaper_page():
    img_lead = ImageCandidate(
        assetId="asset-lead-1",
        semanticMatch=88.0,
        contextualMatch=85.0,
        technicalQuality=90.0,
        overallMatch=87.5,
        status="direct_match",
        aspectRatio=1.778,
        width=1200,
        height=675,
    )
    s1 = make_dummy_story("story-1", "తెలంగాణ బడ్జెట్ సమావేశాలు ప్రారంభం. ఆర్థిక మంత్రి కీలక ప్రకటన చేశారు.", priority=90.0, headline="తెలంగాణ బడ్జెట్ సమావేశాలు ప్రారంభం", images=[img_lead])
    s2 = make_dummy_story("story-2", "హైదరాబాద్ మెట్రో రెండో దశ విస్తరణ పనులకు అనుమతులు లభించాయి.", priority=70.0, headline="హైదరాబాద్ మెట్రో రెండో దశ విస్తరణ")
    s3 = make_dummy_story("story-3", "రైతు రుణమాఫీ నిధుల విడుదల ప్రక్రియ ముమ్మరం.", priority=50.0, headline="రైతు రుణమాఫీ నిధులు")

    batch = EditorialAnalysisBatch(
        edition={"targetRegion": "Telangana"},
        stories=[s1, s2, s3],
        summary={"total": 3},
    )

    blueprint = build_design_blueprint_from_batch(batch, preset_key="broadsheet")
    assert blueprint.schemaVersion == "1.0"
    assert blueprint.page.columns == 6
    assert len(blueprint.stories) == 3

    # Lead story should be identified and placed with lead role
    lead_bp = next(s for s in blueprint.stories if s.storyId == "story-1")
    assert lead_bp.role == "lead"
    assert lead_bp.headline.fontSizePt >= 24.0
    assert lead_bp.image is not None
    assert lead_bp.image.assetId == "asset-lead-1"
    assert blueprint.hardConstraintsValidation.allPassed is True


# ---------------------------------------------------------------------------
# Test 2: Mixed Telugu-English headlines
# ---------------------------------------------------------------------------
def test_mixed_telugu_english_headlines():
    mixed_headline = "ISRO చైర్మన్ తో Telangana IT Minister KTR సమావేశం: AI & Space Hub ఏర్పాటు"
    # Measure width and wrap lines
    line_count, height_pt = TeluguTypographyEngine.calculate_headline_height(
        mixed_headline, font_size_pt=24.0, available_width_pt=400.0
    )
    assert line_count >= 2
    assert height_pt > 40.0

    s = make_dummy_story("story-mixed", "ఈ సమావేశంలో ముఖ్యమైన ఒప్పందాలు జరిగాయి.", priority=85.0, headline=mixed_headline)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)
    lead_bp = blueprint.stories[0]
    assert lead_bp.headline.linesEstimated >= 2
    assert "ISRO" in lead_bp.headline.text


# ---------------------------------------------------------------------------
# Test 3: Long and short articles together
# ---------------------------------------------------------------------------
def test_long_and_short_articles_together():
    long_text = "రాష్ట్రవ్యాప్తంగా నూతన పారిశ్రామిక విధానం అమల్లోకి వచ్చింది. " * 30  # ~1500 chars
    short_text = "రేపు నగరంలో ట్రాఫిక్ ఆంక్షలు అమల్లో ఉంటాయి."  # short brief

    s_long = make_dummy_story("s-long", long_text, priority=88.0, headline="నూతన పారిశ్రామిక విధానం")
    s_short = make_dummy_story("s-short", short_text, priority=35.0, headline="ట్రాఫిక్ ఆంక్షలు")

    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s_long, s_short], summary={"total": 2})
    blueprint = build_design_blueprint_from_batch(batch)

    short_bp = next(s for s in blueprint.stories if s.storyId == "s-short")
    assert short_bp.role == "brief"
    assert short_bp.headline.fontSizePt <= 15.0
    assert blueprint.hardConstraintsValidation.allPassed is True


# ---------------------------------------------------------------------------
# Test 4: High-priority story with no suitable image (text-only fallback)
# ---------------------------------------------------------------------------
def test_high_priority_story_with_no_suitable_image():
    # Priority 92, but no images supplied
    s = make_dummy_story("s-no-img", "కేంద్ర ప్రభుత్వం కీలక చట్ట సవరణ బిల్లును లోక్‌సభలో ప్రవేశపెట్టింది.", priority=92.0, headline="కీలక బిల్లు ప్రవేశం", images=[])
    batch = EditorialAnalysisBatch(edition={"targetRegion": "National"}, stories=[s], summary={"total": 1})

    blueprint = build_design_blueprint_from_batch(batch)
    lead_bp = blueprint.stories[0]
    assert lead_bp.role == "lead"
    assert lead_bp.image is None
    # Composition safely falls back to text-focused layout
    assert lead_bp.composition in {"full_width_headline", "text_only", "lead_dominant"}
    assert blueprint.hardConstraintsValidation.allPassed is True


# ---------------------------------------------------------------------------
# Test 5: High-quality but unrelated image rejected
# ---------------------------------------------------------------------------
def test_high_quality_unrelated_image_rejected():
    # High technical quality 95, but semantic match 15.0 (< 30.0) -> rejected by Step 1
    unrelated_img = ImageCandidate(
        assetId="asset-unrelated",
        semanticMatch=15.0,
        contextualMatch=20.0,
        technicalQuality=95.0,
        overallMatch=28.25,
        status="rejected",
        rejectionReason="Semantic match 15.0 below threshold 30.0",
        aspectRatio=1.5,
        width=1920,
        height=1080,
    )
    s = make_dummy_story("s-reject", "వ్యవసాయ రుణాల పెంపుపై ప్రభుత్వం నిర్ణయం.", priority=82.0, headline="వ్యవసాయ రుణాలు", images=[unrelated_img])
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})

    blueprint = build_design_blueprint_from_batch(batch)
    lead_bp = blueprint.stories[0]
    # Image must NOT be placed because status is rejected / semanticMatch < 30.0
    assert lead_bp.image is None
    assert blueprint.hardConstraintsValidation.allPassed is True


# ---------------------------------------------------------------------------
# Test 6: Long headline multi-line wrapping without clipping
# ---------------------------------------------------------------------------
def test_long_headline_multi_line_no_clipping():
    long_headline = "రాష్ట్ర చరిత్రలోనే కనీవినీ ఎరుగని రీతిలో భారీ సంక్షేమ పథకాలను ప్రారంభించిన ముఖ్యమంత్రి: కోట్లాది మంది పేదలకు ప్రత్యక్ష లబ్ధి చేకూరేలా నూతన ప్రణాళిక"
    s = make_dummy_story("s-long-head", "వివరాలు...", priority=85.0, headline=long_headline)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)

    head_bp = blueprint.stories[0].headline
    assert head_bp.linesEstimated >= 2
    expected_lines, expected_h = TeluguTypographyEngine.calculate_headline_height(
        long_headline, font_size_pt=head_bp.fontSizePt, available_width_pt=blueprint.stories[0].geometry.width
    )
    assert head_bp.linesEstimated == expected_lines
    assert head_bp.geometry.height >= expected_h - 1.0


# ---------------------------------------------------------------------------
# Test 7: Composition overflow and fallback behavior
# ---------------------------------------------------------------------------
def test_composition_overflow_fallback():
    engine = DesignDecisionEngine(preset_key="a4")  # Compact 3-col page
    # If a composition requires 4 columns on a 3-col page or has no image, fallback is triggered
    comp, fallback = engine._select_composition(role="lead", has_approved_image=False, char_count=1000, preferred_comp="image_above_text")
    assert comp == "full_width_headline"
    assert fallback is not None
    assert "Fallback from image_above_text" in fallback


# ---------------------------------------------------------------------------
# Test 8: L-shaped and U-shaped text flow modes
# ---------------------------------------------------------------------------
def test_l_shaped_and_u_shaped_text_flow():
    engine = DesignDecisionEngine(preset_key="broadsheet")
    s = make_dummy_story("s-flow", "కథనం వివరాలు...", priority=85.0)
    img = ImageCandidate(
        assetId="img-flow-1",
        semanticMatch=80.0,
        contextualMatch=80.0,
        technicalQuality=85.0,
        overallMatch=80.75,
        status="candidate",
        aspectRatio=1.5,
        width=1000,
        height=667,
    )
    # L-shaped blueprint
    bp_l = engine._build_story_blueprint(s, "lead", "l_shaped_flow", 0, 4, 100.0, 300.0, img)
    assert bp_l.body.flowMode == "l_wrap"
    assert bp_l.image is not None

    # U-shaped blueprint
    bp_u = engine._build_story_blueprint(s, "lead", "u_shaped_flow", 0, 6, 100.0, 300.0, img)
    assert bp_u.body.flowMode == "u_wrap"
    assert bp_u.image is not None


# ---------------------------------------------------------------------------
# Test 9: Missing or invalid asset IDs handled / flagged
# ---------------------------------------------------------------------------
def test_missing_or_invalid_asset_ids_rejected():
    s = make_dummy_story("s-bad-asset", "వార్త...", priority=85.0)
    img_valid = ImageCandidate(
        assetId="valid-asset-99",
        semanticMatch=80.0,
        contextualMatch=80.0,
        technicalQuality=80.0,
        overallMatch=80.0,
        status="candidate",
        aspectRatio=1.5,
        width=800,
        height=600,
    )
    s.imageCandidates = [img_valid]
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})

    engine = DesignDecisionEngine(preset_key="broadsheet")
    candidate = engine.generate_candidate("cand-test", "lead_classic_3col", [s], "s-bad-asset")

    # If valid_asset_ids does NOT include the asset, validation must catch it
    passed = candidate.validate_hard_constraints({"s-bad-asset"}, valid_asset_ids={"some-other-asset"})
    assert passed is False
    assert candidate.hard_constraints.invalidAssets == 1


# ---------------------------------------------------------------------------
# Test 10: Duplicate stories and follow-up handling
# ---------------------------------------------------------------------------
def test_duplicate_stories_and_followup_handling():
    s_orig = make_dummy_story("s-orig", "ప్రధాన వార్త అసలు ప్రతి.", priority=80.0)
    s_dup = make_dummy_story("s-dup", "ప్రధాన వార్త అసలు ప్రతి.", priority=80.0, duplicate_type="exact_duplicate")
    s_followup = make_dummy_story("s-follow", "మంత్రి పర్యటన కొనసాగింపు విశేషాలు.", priority=60.0, duplicate_type="follow_up")

    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s_orig, s_dup, s_followup], summary={"total": 3})
    blueprint = build_design_blueprint_from_batch(batch)

    placed_ids = {st.storyId for st in blueprint.stories}
    assert "s-orig" in placed_ids
    assert "s-follow" in placed_ids
    # Exact duplicate should NOT occupy duplicate space on the page
    assert "s-dup" not in placed_ids


# ---------------------------------------------------------------------------
# Test 11: Different page sizes and column configurations
# ---------------------------------------------------------------------------
def test_different_page_sizes_and_columns():
    presets = ["broadsheet", "berliner", "tabloid", "a3", "a4", "broadsheet_8col"]
    for p in presets:
        grid = PageGrid(p)
        assert grid.columns >= 3
        assert grid.content_width_pt > 0
        assert grid.column_width_pt > 0
        assert grid.printable_bottom_pt() > grid.printable_top_pt()

        # Check column x coordinates are monotonic
        xs = [grid.column_x_pt(c) for c in range(grid.columns)]
        for i in range(len(xs) - 1):
            assert xs[i + 1] > xs[i]


# ---------------------------------------------------------------------------
# Test 12: Full page with crowded content
# ---------------------------------------------------------------------------
def test_full_page_crowded_content():
    stories = [
        make_dummy_story(f"story-{i}", f"కథనం {i} ముఖ్యమైన సమాచారం మరియు విశ్లేషణ.", priority=90.0 - (i * 8.0))
        for i in range(6)
    ]
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=stories, summary={"total": 6})
    blueprint = build_design_blueprint_from_batch(batch, preset_key="broadsheet")

    # Hard constraints must pass: zero overlaps, zero bounds violations
    assert blueprint.hardConstraintsValidation.allPassed is True
    assert blueprint.hardConstraintsValidation.overlapsDetected == 0
    assert blueprint.hardConstraintsValidation.boundsViolations == 0


# ---------------------------------------------------------------------------
# Test 13: Layout whitespace and balance optimization score
# ---------------------------------------------------------------------------
def test_excessive_whitespace_balance_optimization():
    s1 = make_dummy_story("s-lead", "ప్రధాన కథనం వివరాలు...", priority=90.0)
    s2 = make_dummy_story("s-sec", "రెండో కథనం వివరాలు...", priority=70.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s1, s2], summary={"total": 2})

    blueprint = build_design_blueprint_from_batch(batch, preset_key="broadsheet")
    opt = blueprint.optimizationScore
    # Optimization score must be calculated and have all subscores
    assert 0.0 <= opt.totalScore <= 100.0
    assert 0.0 <= opt.hierarchyScore <= 100.0
    assert 0.0 <= opt.alignmentScore <= 100.0
    assert 0.0 <= opt.readabilityScore <= 100.0
    assert 0.0 <= opt.balanceScore <= 100.0
    assert len(opt.decisionNotes) > 0


# ---------------------------------------------------------------------------
# Test 14: Blueprint schema validation and renderer contract (schemaVersion 1.0)
# ---------------------------------------------------------------------------
def test_blueprint_schema_validation_and_renderer_contract():
    s = make_dummy_story("s-contract", "నిబంధనల ప్రకారం పరీక్షించబడిన కథనం.", priority=85.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})

    blueprint = build_design_blueprint_from_batch(batch)
    # Serialize to JSON and parse back
    raw_json = blueprint.model_dump_json()
    parsed_dict = json.loads(raw_json)

    assert parsed_dict["schemaVersion"] == "1.0"
    assert "page" in parsed_dict
    assert "designTokens" in parsed_dict
    assert "stories" in parsed_dict
    assert "hardConstraintsValidation" in parsed_dict
    assert "optimizationScore" in parsed_dict

    # Re-instantiate Pydantic model from JSON dict
    reconstructed = DesignBlueprint.model_validate(parsed_dict)
    assert reconstructed.blueprintId == blueprint.blueprintId
    assert reconstructed.stories[0].storyId == "s-contract"


# ---------------------------------------------------------------------------
# Test 15: Edition space reports and decision schema contracts
# ---------------------------------------------------------------------------
def test_edition_space_reports_and_decision():
    from app.schemas import PageSpaceReport, EditionSpaceDecision, SpaceDecisionOption, PagePlan, StoryPlan

    report = PageSpaceReport(
        page=2,
        used_area_percentage=48.5,
        remaining_percentage=51.5,
        status="underfilled",
        unfilled_columns=3
    )
    assert report.page == 2
    assert report.status == "underfilled"

    decision = EditionSpaceDecision(
        required=True,
        page=2,
        empty_percentage=51.5,
        message="Page 2 underfilled",
        suggested_action="compact_pages",
        options=[
            SpaceDecisionOption(id="compact_pages", label="Compact to 1 page", description="Fit stories on 1 page"),
            SpaceDecisionOption(id="expand_images", label="Expand images", description="Enlarge photos on page 1")
        ]
    )
    assert decision.required is True
    assert decision.suggested_action == "compact_pages"
    assert len(decision.options) == 2

    # Validate integration with PagePlan
    story = StoryPlan(
        id="s1",
        importance=8,
        category="sports",
        headline="భారత్ ఘన విజయం",
        summary="మ్యాచ్ సారాంశం",
        related=[],
        headline_treatment="reverse_strap",
        accent="reverse_banner"
    )
    plan = PagePlan(
        lead_id="s1",
        stories=[story],
        edition_mode="lead_dominant",
        page_space_reports=[report],
        space_decision=decision,
        model="test_model"
    )
    assert plan.stories[0].headline_treatment == "reverse_strap"
    assert plan.stories[0].accent == "reverse_banner"
    assert plan.space_decision.suggested_action == "compact_pages"
    assert len(plan.page_space_reports) == 1

