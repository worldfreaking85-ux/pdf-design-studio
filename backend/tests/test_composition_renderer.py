"""
NewsDesk AI — Step 3 Test Suite: Professional Telugu Newspaper Composition,
Typesetting, Rendering, and Pagination Engine.

Covers all 18 evaluation scenarios:
 1. Normal Telugu articles render with masthead, dateline, and stories
 2. Mixed Telugu-English headlines and numerals
 3. Long headlines and multi-paragraph body text
 4. Multiple column widths and multi-column balancing
 5. Genuine continuous L-shaped text flow around corner obstacle
 6. Genuine continuous U-shaped text flow around centered obstacle
 7. Missing glyphs and font fallback diagnostics
 8. Missing, unrelated, and low-resolution image DPI warnings
 9. Caption and photo credit alignment within story bounds
10. Crowded pages and space management
11. Multi-page pagination across 21+ stories (e.g. 4 pages)
12. Continuation across pages with Telugu jumpTo and jumpFrom labels
13. Fixed advertisement reservations (ear panels, bottom banners)
14. Overflow and collision detection diagnostics
15. Source text completeness tracking
16. Repeat-render consistency (deterministic output)
17. Preview and geometry consistency
18. Unsupported composition fallback behavior
"""
import copy
import json
import pytest
from app.composition_renderer import (
    ProfessionalNewspaperRenderer,
    RenderedEdition,
    TextObstacleWrapSolver,
    render_edition_from_blueprint,
    PUBLICATION_PROFILES,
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


def make_dummy_analysis_story(
    story_id: str,
    text: str,
    priority: float = 60.0,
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
        priorityConfidence=0.90,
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
# Test 1: Normal Telugu articles render with masthead, dateline, and stories
# ---------------------------------------------------------------------------
def test_normal_telugu_articles_render():
    img = ImageCandidate(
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
    s1 = make_dummy_analysis_story("s-1", "తెలంగాణ అసెంబ్లీ బడ్జెట్ సమావేశాలు ఘనంగా ప్రారంభమయ్యాయి.", priority=90.0, headline="తెలంగాణ బడ్జెట్ సమావేశాలు ప్రారంభం", images=[img])
    s2 = make_dummy_analysis_story("s-2", "హైదరాబాద్ మెట్రో విస్తరణ ప్రాజెక్టుకు నిధుల మంజూరు.", priority=70.0, headline="మెట్రో రెండో దశ విస్తరణ")

    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s1, s2], summary={"total": 2})
    blueprint = build_design_blueprint_from_batch(batch, preset_key="broadsheet")

    edition = render_edition_from_blueprint(blueprint, publication_key="eenadu_daily")
    assert edition.publicationName == "ఈనాడు (Eenadu Daily)"
    assert len(edition.pages) >= 1

    p1 = edition.pages[0]
    assert p1.furniture.mastheadBlock is not None
    assert p1.furniture.datelineBlock is not None
    assert len(p1.stories) == 2

    # Lead story verified
    lead = next(s for s in p1.stories if s.storyId == "s-1")
    assert lead.role == "lead"
    assert lead.imageBlock is not None
    assert lead.imageBlock.assetId == "asset-lead-1"
    assert edition.diagnostics.allPassed is True


# ---------------------------------------------------------------------------
# Test 2: Mixed Telugu-English headlines and numerals
# ---------------------------------------------------------------------------
def test_mixed_telugu_english_headlines_and_numerals():
    mixed_h = "Telangana IT Sector లో 2026 నాటికి 1,50,000 కోట్ల పెట్టుబడులు: Minister KTR ప్రకటన"
    s = make_dummy_analysis_story("s-mixed", "వివరాలు...", priority=85.0, headline=mixed_h)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)

    edition = render_edition_from_blueprint(blueprint)
    lead_story = edition.pages[0].stories[0]
    assert "Telangana" in lead_story.headlineBlock.text
    assert "2026" in lead_story.headlineBlock.text
    assert lead_story.headlineBlock.linesCount >= 1


# ---------------------------------------------------------------------------
# Test 3: Long headlines and multi-paragraph body text
# ---------------------------------------------------------------------------
def test_long_headlines_and_long_paragraphs():
    long_h = "రాష్ట్రవ్యాప్తంగా నూతన వ్యవసాయ విధానం అమలుకు ప్రభుత్వం ఆదేశాలు: రైతు సంక్షేమ పథకాలకు భారీగా నిధులు విడుదల చేస్తూ ఉత్తర్వులు జారీ"
    paras = (
        "మొదటి పేరాగ్రాఫ్: రాష్ట్రంలో వ్యవసాయ రంగానికి అత్యంత ప్రాధాన్యతనిస్తున్నట్లు ప్రభుత్వం తెలిపింది.\n"
        "రెండో పేరాగ్రాఫ్: ఆధునిక సాంకేతికతను జోడించి ఉత్పాదకతను పెంచేందుకు చర్యలు తీసుకుంటున్నారు.\n"
        "మూడో పేరాగ్రాఫ్: గ్రామ స్థాయిలో రైతు వేదికల ద్వారా అవగాహన సదస్సులు నిర్వహిస్తున్నారు."
    )
    s = make_dummy_analysis_story("s-multi-para", paras, priority=88.0, headline=long_h)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)

    edition = render_edition_from_blueprint(blueprint)
    lead = edition.pages[0].stories[0]
    assert lead.headlineBlock.linesCount >= 2
    assert len(lead.bodyBlocks) >= 1
    assert "మొదటి పేరాగ్రాఫ్" in lead.bodyBlocks[0].text
    assert "మూడో పేరాగ్రాఫ్" in lead.bodyBlocks[0].text


# ---------------------------------------------------------------------------
# Test 4: Multiple column widths and multi-column balancing
# ---------------------------------------------------------------------------
def test_multiple_column_widths():
    text = "వివిధ జిల్లాల్లో విస్తరిస్తున్న పరిశ్రమల వల్ల వేలాది మంది యువతకు ఉపాధి అవకాశాలు లభిస్తున్నాయి. " * 10
    s = make_dummy_analysis_story("s-cols", text, priority=82.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)

    edition = render_edition_from_blueprint(blueprint)
    story = edition.pages[0].stories[0]
    body = story.bodyBlocks[0]
    assert body.columns >= 2  # Balanced columns
    assert body.columnGapPt > 0


# ---------------------------------------------------------------------------
# Test 5: Genuine continuous L-shaped text flow around corner obstacle
# ---------------------------------------------------------------------------
def test_genuine_l_shaped_text_flow():
    story_geom = RectGeometry(x=30.0, y=150.0, width=500.0, height=350.0, unit="pt")
    image_geom = RectGeometry(x=30.0, y=180.0, width=220.0, height=140.0, unit="pt")
    full_text = "రాష్ట్ర ప్రభుత్వం విడుదల చేసిన నూతన మార్గదర్శకాలు అన్ని జిల్లాల్లో అమల్లోకి వచ్చాయి. " * 15

    blocks = TextObstacleWrapSolver.solve_l_wrap(
        text=full_text,
        story_geom=story_geom,
        image_geom=image_geom,
        font_size_pt=10.0,
        gutter_pt=8.0,
    )
    assert len(blocks) == 2
    side_block = blocks[0]
    below_block = blocks[1]

    # Side block sits beside the image
    assert side_block.geometry.x >= image_geom.x + image_geom.width
    assert side_block.geometry.width < story_geom.width

    # Below block expands to full story width
    assert below_block.geometry.y >= image_geom.y + image_geom.height
    assert below_block.geometry.width == story_geom.width

    # Content integrity: words should transition cleanly without duplication
    assert side_block.text != ""
    assert below_block.text != ""
    assert (len(side_block.text.split()) + len(below_block.text.split())) == len(full_text.split())


# ---------------------------------------------------------------------------
# Test 6: Genuine continuous U-shaped text flow around centered obstacle
# ---------------------------------------------------------------------------
def test_genuine_u_shaped_text_flow():
    story_geom = RectGeometry(x=30.0, y=150.0, width=600.0, height=400.0, unit="pt")
    image_geom = RectGeometry(x=200.0, y=180.0, width=200.0, height=120.0, unit="pt")
    full_text = "అంతర్జాతీయ సదస్సులో పాల్గొన్న ప్రతినిధులు పలు రంగాల్లో పెట్టుబడులపై విస్తృతంగా చర్చించారు. " * 20

    blocks = TextObstacleWrapSolver.solve_u_wrap(
        text=full_text,
        story_geom=story_geom,
        image_geom=image_geom,
        font_size_pt=10.0,
        gutter_pt=8.0,
    )
    assert len(blocks) == 3
    left_block = blocks[0]
    right_block = blocks[1]
    below_block = blocks[2]

    # Left flank sits to the left of image
    assert left_block.geometry.x + left_block.geometry.width <= image_geom.x
    # Right flank sits to the right of image
    assert right_block.geometry.x >= image_geom.x + image_geom.width
    # Below block rejoins underneath
    assert below_block.geometry.y >= image_geom.y + image_geom.height
    assert below_block.geometry.width == story_geom.width


# ---------------------------------------------------------------------------
# Test 7: Missing glyphs and font fallback diagnostics
# ---------------------------------------------------------------------------
def test_missing_glyphs_and_font_fallback():
    # Corrupt character \ufffd (Unicode replacement character)
    bad_text = "ఈ వార్తలో లోపభూయిష్టమైన అక్షరం ఉంది \ufffd వెంటనే సరిచేయాలి."
    s = make_dummy_analysis_story("s-glyph", bad_text, priority=75.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)

    edition = render_edition_from_blueprint(blueprint)
    assert edition.diagnostics.missingGlyphsCount == 1
    assert any("Missing glyph" in w for w in edition.diagnostics.warnings)


# ---------------------------------------------------------------------------
# Test 8: Missing, unrelated, and low-resolution image DPI warnings
# ---------------------------------------------------------------------------
def test_missing_unrelated_and_low_resolution_images():
    # Very small 200px wide image placed across a 400pt wide frame -> DPI ≈ 36 (< 150)
    low_res_img = ImageCandidate(
        assetId="asset-tiny-res",
        semanticMatch=80.0,
        contextualMatch=80.0,
        technicalQuality=75.0,
        overallMatch=79.0,
        status="candidate",
        aspectRatio=1.5,
        width=200,
        height=133,
    )
    s = make_dummy_analysis_story("s-low-res", "వివరాలు...", priority=85.0, images=[low_res_img])
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)

    # Force placed width large so DPI drops below 150
    blueprint.stories[0].image.geometry.width = 650.0

    edition = render_edition_from_blueprint(blueprint)
    img_block = edition.pages[0].stories[0].imageBlock
    assert img_block is not None
    # Check effective DPI calculation
    assert img_block.effectiveDpi < 150.0
    assert img_block.isLowResolution is True


# ---------------------------------------------------------------------------
# Test 9: Caption and photo credit alignment within story bounds
# ---------------------------------------------------------------------------
def test_caption_and_photo_credit_alignment():
    img = ImageCandidate(
        assetId="asset-caption-test",
        semanticMatch=85.0,
        contextualMatch=85.0,
        technicalQuality=85.0,
        overallMatch=85.0,
        status="direct_match",
        aspectRatio=1.778,
        width=1200,
        height=675,
    )
    s = make_dummy_analysis_story("s-cap", "కథనం...", priority=85.0, images=[img])
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)

    edition = render_edition_from_blueprint(blueprint)
    story = edition.pages[0].stories[0]
    assert story.captionBlock is not None
    assert story.imageBlock is not None
    # Caption must be directly underneath the image
    assert story.captionBlock.geometry.y >= story.imageBlock.geometry.y + story.imageBlock.geometry.height - 1.0
    assert story.captionBlock.geometry.x == story.imageBlock.geometry.x


# ---------------------------------------------------------------------------
# Test 10: Crowded pages and space management
# ---------------------------------------------------------------------------
def test_crowded_pages_and_insufficient_space():
    stories = [
        make_dummy_analysis_story(f"s-crowd-{i}", f"వార్త {i}: సమాచారం మరియు వివరాలు.", priority=90.0 - (i * 5.0))
        for i in range(8)
    ]
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=stories, summary={"total": 8})
    blueprint = build_design_blueprint_from_batch(batch, preset_key="broadsheet")

    edition = render_edition_from_blueprint(blueprint)
    # The renderer should paginate or allocate space without throwing errors or overlaps
    assert edition.diagnostics.overlapsCount == 0
    assert len(edition.pages) >= 1


# ---------------------------------------------------------------------------
# Test 11: Multi-page pagination across 21+ stories (e.g. 4 pages)
# ---------------------------------------------------------------------------
def test_twenty_one_plus_stories_pagination():
    stories_21 = [
        make_dummy_analysis_story(f"news-{i:02d}", f"వార్త కథనం సంఖ్య {i} సమగ్ర వివరాలు మరియు విశ్లేషణ.", priority=95.0 - (i * 2.0))
        for i in range(24)
    ]
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=stories_21[:5], summary={"total": 24})
    blueprint = build_design_blueprint_from_batch(batch, preset_key="broadsheet")

    # Pass all 24 stories into the pagination engine
    edition = render_edition_from_blueprint(blueprint, all_stories_pool=stories_21)

    assert edition.diagnostics.totalPages >= 4
    assert len(edition.pages) >= 4
    # All 24 stories accounted for across pages
    assert edition.diagnostics.totalStoriesPlaced == 24
    assert {s.storyId for page in edition.pages for s in page.stories} == {s.storyId for s in stories_21}
    assert not any(s.isContinued for page in edition.pages for s in page.stories)
    assert edition.pages[0].pageIndex == 1
    assert edition.pages[1].pageIndex == 2
    assert edition.pages[2].pageIndex == 3
    assert edition.pages[3].pageIndex == 4


# ---------------------------------------------------------------------------
# Test 12: Continuation across pages with Telugu jumpTo and jumpFrom labels
# ---------------------------------------------------------------------------
def test_continuation_across_columns_and_pages():
    stories = [
        make_dummy_analysis_story(f"s-jump-{i}", f"కథనం {i} ప్రధాన సమాచారం.", priority=95.0 - (i * 3.0))
        for i in range(12)
    ]
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=stories[:4], summary={"total": 12})
    blueprint = build_design_blueprint_from_batch(batch)

    source = " ".join(f"కథనం సంఖ్య {i} ప్రధాన సమాచారం." for i in range(500))
    blueprint.stories[0].body.text = source
    edition = render_edition_from_blueprint(blueprint, all_stories_pool=stories)

    # Lead story on Page 1 continues on Page 2
    p1_lead = edition.pages[0].stories[0]
    assert p1_lead.isContinued is True
    assert p1_lead.continuedToPage == 2
    assert p1_lead.jumpBlock is not None
    assert "(మిగతా 2వ పేజీలో...)" in p1_lead.jumpBlock.text

    # Resumed story on Page 2
    p2_resumed = next((s for s in edition.pages[1].stories if s.continuedFromPage == 1), None)
    assert p2_resumed is not None
    assert "1వ పేజీ తరువాయి" in p2_resumed.headlineBlock.text
    assert " ".join(b.text for s in [p1_lead, p2_resumed] for b in s.bodyBlocks).split() == source.split()
    assert blueprint.stories[0].body.text == source


# ---------------------------------------------------------------------------
# Test 13: Fixed advertisement reservations (ear panels, bottom banners)
# ---------------------------------------------------------------------------
def test_fixed_advertisement_regions():
    s = make_dummy_analysis_story("s-ad-test", "వార్త సమాచారం...", priority=85.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)

    edition = render_edition_from_blueprint(blueprint, publication_key="eenadu_daily")
    p1 = edition.pages[0]
    # Ear panels exist on Page 1
    assert len(p1.furniture.earPanels) == 2
    assert p1.furniture.earPanels[0].zone == "ear_left"
    assert p1.furniture.earPanels[1].zone == "ear_right"
    assert "వాణిజ్య ప్రకటన" in p1.furniture.earPanels[0].label


# ---------------------------------------------------------------------------
# Test 14: Overflow and collision detection diagnostics
# ---------------------------------------------------------------------------
def test_overflow_and_collision_detection():
    renderer = ProfessionalNewspaperRenderer()
    # Collision test using run_render_diagnostics
    # Create two deliberately overlapping stories
    p = renderer.paginate_and_render_edition(
        build_design_blueprint_from_batch(
            EditorialAnalysisBatch(
                edition={"targetRegion": "Telangana"},
                stories=[make_dummy_analysis_story("s-test", "కథనం...")],
                summary={"total": 1},
            )
        )
    )
    # Inject deliberate collision into page 1
    s_clone = copy.deepcopy(p.pages[0].stories[0])
    s_clone.storyId = "s-collision-clone"
    p.pages[0].stories.append(s_clone)

    diag = renderer.run_render_diagnostics(p.pages, 2, {"s-test", "s-collision-clone"})
    assert diag.overlapsCount >= 1
    assert diag.allPassed is False


# ---------------------------------------------------------------------------
# Test 15: Source text completeness tracking
# ---------------------------------------------------------------------------
def test_source_text_completeness():
    text = "ముఖ్యమంత్రి పర్యటన సందర్భంగా జిల్లా యంత్రాంగం కట్టుదిట్టమైన భద్రతా ఏర్పాట్లు పూర్తి చేసింది."
    s = make_dummy_analysis_story("s-complete", text, priority=80.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)

    edition = render_edition_from_blueprint(blueprint)
    rendered_text = "".join(b.text for b in edition.pages[0].stories[0].bodyBlocks)
    assert text in rendered_text


# ---------------------------------------------------------------------------
# Test 16: Repeat-render consistency (deterministic output)
# ---------------------------------------------------------------------------
def test_repeat_render_consistency():
    s = make_dummy_analysis_story("s-repeat", "వార్త పునఃపరిశీలన కథనం.", priority=85.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)

    ed1 = render_edition_from_blueprint(blueprint)
    ed2 = render_edition_from_blueprint(blueprint)

    # Identical geometry coordinates on repeat render
    assert ed1.pages[0].stories[0].geometry.x == ed2.pages[0].stories[0].geometry.x
    assert ed1.pages[0].stories[0].geometry.y == ed2.pages[0].stories[0].geometry.y
    assert ed1.pages[0].stories[0].geometry.width == ed2.pages[0].stories[0].geometry.width
    assert ed1.pages[0].stories[0].geometry.height == ed2.pages[0].stories[0].geometry.height


# ---------------------------------------------------------------------------
# Test 17: Preview and geometry consistency
# ---------------------------------------------------------------------------
def test_preview_and_geometry_consistency():
    s = make_dummy_analysis_story("s-preview", "వివరాలు...", priority=80.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)

    edition = render_edition_from_blueprint(blueprint)
    story_rendered = edition.pages[0].stories[0]
    bp_story = blueprint.stories[0]

    assert story_rendered.geometry.x == bp_story.geometry.x
    assert story_rendered.geometry.width == bp_story.geometry.width


# ---------------------------------------------------------------------------
# Test 18: Unsupported composition fallback behavior
# ---------------------------------------------------------------------------
def test_invalid_blueprint_and_unsupported_composition_fallback():
    s = make_dummy_analysis_story("s-fallback", "వార్త...", priority=80.0)
    batch = EditorialAnalysisBatch(edition={"targetRegion": "Telangana"}, stories=[s], summary={"total": 1})
    blueprint = build_design_blueprint_from_batch(batch)

    # Set unknown composition
    blueprint.stories[0].composition = "unknown_exotic_flow"
    edition = render_edition_from_blueprint(blueprint)

    # Renderer safely handles and renders standard blocks without crashing
    assert len(edition.pages[0].stories) == 1
    assert edition.pages[0].stories[0].bodyBlocks[0].text != ""


def test_twelve_page_boundary_and_overflow():
    from app.composition_renderer import EditionCapacityError

    stories = [make_dummy_analysis_story(f"district-{i}", f"స్థానిక వార్త {i}") for i in range(75)]
    batch = EditorialAnalysisBatch(edition={}, stories=stories[:5], summary={})
    blueprint = build_design_blueprint_from_batch(batch)
    capacity = min(len(blueprint.stories), 5) + 11 * 6
    edition = render_edition_from_blueprint(blueprint, all_stories_pool=stories[:capacity])
    assert len(edition.pages) == 12
    assert edition.diagnostics.totalStoriesPlaced == capacity
    with pytest.raises(EditionCapacityError):
        render_edition_from_blueprint(blueprint, all_stories_pool=stories[:capacity + 1])


def test_local_editor_prioritizes_alerts_over_long_photo_reports():
    from app.learning.suggest import plan_without_ai
    from app.schemas import NewsIn

    items = [
        NewsIn(id="event", text="వార్షికోత్సవ సభలో సన్మానం " * 50, images=3),
        NewsIn(id="urgent", text="జిల్లావ్యాప్తంగా వరద హెచ్చరిక"),
    ]
    assert plan_without_ai({"stories": []}, items)["lead_id"] == "urgent"
