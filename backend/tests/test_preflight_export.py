"""
NewsDesk AI — Step 5 Test Suite: Final Preflight, Export and Delivery Engine

Covers all 12 critical acceptance scenarios:
 1. Immutable Production Snapshot & Cryptographic Hash Freeze
 2. Mandatory Story Completeness Gate (H = 0 on missing story)
 3. Mandatory Paragraph & Text Completeness Gate (no empty body text)
 4. Telugu Continuation & Jump Pairing Integrity (Xవ పేజీ తరువాయి <-> Xవ పేజీ నుండి)
 5. Page Bounds Containment & Bleed Margin Adherence (3mm / 8.5pt)
 6. Zero Box Collisions & Unintended Overlaps
 7. Telugu Unicode, NFC Normalization & Glyph Integrity (tofu / orphan virama detection)
 8. Image DPI Prepress Resolution Gates (Print Web Offset >= 150 DPI, Digital >= 72 DPI)
 9. Zero Image Distortion & Aspect Ratio Preservation (< 1.5% tolerance)
10. PyMuPDF Deliverable Generation (PDF/X Print PDF, Digital PDF, E-Paper images & manifest)
11. Post-Export Prepress Inspection & Text Fidelity Extraction (>= 90% string match)
12. Delivery Gate: Approval (H = 1) vs Rejection with Actionable Error Routing
"""
import copy
import os
import tempfile
import pytest

from app.composition_renderer import (
    AdBlock,
    PageFurniture,
    PublicationProfile,
    RenderedEdition,
    RenderedImageBlock,
    RenderedPage,
    RenderedShapeBlock,
    RenderedStoryComposition,
    RenderedTextBlock,
    render_edition_from_blueprint,
)
from app.design_engine import (
    DesignBlueprint,
    RectGeometry,
    StoryBlueprint,
    build_design_blueprint_from_batch,
)
from app.editorial_analysis import (
    ContentMetrics,
    DuplicateRelation,
    EditorialAnalysisBatch,
    EditorialStoryAnalysis,
    FactorScores,
    ImageCandidate,
    RecommendedDesignInputs,
)
from app.preflight_export import (
    DefectFailureRouter,
    DefectResponsibleStage,
    DeliveryStatus,
    DeterministicPreflightAuditor,
    ExportInspectionReport,
    PostExportInspector,
    PreflightCheckResult,
    PreflightSeverity,
    PrepressTarget,
    ProductionDeliveryGate,
    ProductionDeliveryReport,
    ProductionExportEngine,
    ProductionManifest,
    ProductionSnapshot,
    compute_sha256,
    create_production_snapshot,
    execute_preflight_and_export,
)


# ---------------------------------------------------------------------------
# Test Fixtures & Helpers
# ---------------------------------------------------------------------------

def make_dummy_editorial_story(
    story_id: str,
    headline: str,
    body: str,
    priority: float = 70.0,
    has_image: bool = False,
    effective_dpi: float = 220.0,
) -> EditorialStoryAnalysis:
    words = body.split()
    images = []
    if has_image:
        images.append(ImageCandidate(
            assetId=f"img_{story_id}",
            semanticMatch=90.0,
            contextualMatch=85.0,
            technicalQuality=88.0,
            overallMatch=87.5,
            aspectRatio=1.778,
            width=1200,
            height=675,
            orientation="landscape",
        ))

    return EditorialStoryAnalysis(
        storyId=story_id,
        originalText=body,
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
            characterCount=len(body),
            wordCount=len(words),
            paragraphCount=max(1, len(body.splitlines())),
            estimatedLines=max(1, len(words) // 5),
            dominantLanguage="te",
        ),
        imageCandidates=images,
        duplicateRelation=DuplicateRelation(relationType="original"),
        editorialFlags=[],
        recommendedDesignInputs=RecommendedDesignInputs(
            prominence="lead" if priority >= 80 else "medium",
            textDensity="medium",
            imageAvailability="suitable_candidate" if images else "text_only",
            suggestedComposition="lead" if priority >= 80 else "secondary",
        ),
    )


def build_test_edition(num_stories: int = 4, target_dpi: float = 220.0) -> tuple[RenderedEdition, DesignBlueprint, EditorialAnalysisBatch]:
    news_items = [
        make_dummy_editorial_story(
            story_id=f"story_{i}",
            headline=f"ప్రజా సంక్షేమ పథకాల విస్తరణకు ప్రభుత్వం శ్రీకారం {i}",
            body=f"తెలంగాణ రాష్ట్ర వ్యాప్తంగా నూతన అభివృద్ధి కార్యక్రమాలు ముమ్మరంగా ప్రారంభమయ్యాయి. గ్రామీణ ప్రాంతాలలో మౌలిక వసతుల కల్పనకు ప్రాధాన్యత ఇస్తూ ప్రభుత్వం నిధులు విడుదల చేసింది. ప్రజల జీవన ప్రమాణాలు మెరుగుపరచడమే లక్ష్యంగా అన్ని శాఖలు సమన్వయంతో పనిచేస్తున్నాయి. {i}",
            priority=85.0 - (i * 8.0),
            has_image=(i == 0),
            effective_dpi=target_dpi,
        )
        for i in range(num_stories)
    ]
    batch = EditorialAnalysisBatch(
        edition={"targetRegion": "Telangana"},
        stories=news_items,
        summary={"total": num_stories},
    )
    blueprint = build_design_blueprint_from_batch(batch, preset_key="broadsheet")
    edition = render_edition_from_blueprint(blueprint, all_stories_pool=news_items)
    # If image block exists, set effectiveDpi
    for p in edition.pages:
        for s in p.stories:
            if s.imageBlock:
                s.imageBlock.effectiveDpi = target_dpi
    return edition, blueprint, batch


# ---------------------------------------------------------------------------
# Test Cases
# ---------------------------------------------------------------------------

def test_immutable_production_snapshot_hash_freeze():
    """Test 1: Snapshot freezing, deterministic SHA-256 calculation, and immutability."""
    edition, blueprint, batch = build_test_edition()
    snapshot = create_production_snapshot(edition, blueprint, batch)

    assert snapshot.manifest.snapshotId.startswith("snap-")
    assert snapshot.manifest.contentHashSha256 != ""
    assert snapshot.manifest.layoutHashSha256 != ""
    assert snapshot.manifest.manifestHashSha256 != ""
    assert snapshot.isFrozen is True

    # Mutating local edition copy must not affect frozen snapshot
    edition.pages[0].stories[0].headlineBlock.text = "మార్చిన శీర్షిక"
    assert snapshot.edition.pages[0].stories[0].headlineBlock.text != "మార్చిన శీర్షిక"

    # Hashing changed content produces different hash
    new_snapshot = create_production_snapshot(edition, blueprint, batch)
    assert new_snapshot.manifest.contentHashSha256 != snapshot.manifest.contentHashSha256


def test_preflight_story_completeness_gate():
    """Test 2: Mandatory gate fails (H=0) and routes to step3_render if an approved story is missing."""
    edition, blueprint, batch = build_test_edition(num_stories=3)
    # Simulate missing story: remove story_2 from rendered edition
    edition.pages[0].stories = [s for s in edition.pages[0].stories if s.storyId != "story_2"]

    snapshot = create_production_snapshot(edition, blueprint, batch)
    results = DeterministicPreflightAuditor.audit_snapshot(snapshot)

    story_rule = next((r for r in results if r.ruleId == "STORY_COMPLETENESS"), None)
    assert story_rule is not None
    assert story_rule.status == "FAILED"
    assert story_rule.severity == PreflightSeverity.MANDATORY
    assert story_rule.responsibleStage == DefectResponsibleStage.STEP3_RENDER

    routing = DefectFailureRouter.evaluate_routing(results)
    assert routing.isRerouteRequired is True
    assert routing.targetStage == DefectResponsibleStage.STEP3_RENDER
    assert routing.contentPreservationGuarantee is True


def test_preflight_paragraph_integrity_gate():
    """Test 3: Mandatory check fails if a story body block is empty or contains zero lines."""
    edition, blueprint, batch = build_test_edition()
    # Set empty body on story 0
    edition.pages[0].stories[0].bodyBlocks = [
        RenderedTextBlock(
            id="empty_body",
            role="body",
            text="",
            fontFamily="Noto Sans Telugu",
            fontSizePt=10.0,
            linesRendered=[],
            geometry=RectGeometry(x=0, y=0, width=100, height=100),
        )
    ]

    snapshot = create_production_snapshot(edition, blueprint, batch)
    results = DeterministicPreflightAuditor.audit_snapshot(snapshot)

    para_rule = next((r for r in results if r.ruleId == "PARAGRAPH_INTEGRITY"), None)
    assert para_rule is not None
    assert para_rule.status == "FAILED"
    assert para_rule.severity == PreflightSeverity.MANDATORY


def test_preflight_continuation_jump_matching():
    """Test 4: Telugu continuation jump pairing and dangling link detection."""
    edition, blueprint, batch = build_test_edition()
    page1 = edition.pages[0]

    # Add artificial Page 2 to test continuation
    page2 = copy.deepcopy(page1)
    page2.pageIndex = 2
    page2.furniture.mastheadBlock = None
    page2.furniture.folioHeader = RenderedTextBlock(
        id="folio_2",
        role="folio",
        text="వార్తలు - పేజీ 2",
        fontFamily="Noto Sans Telugu",
        fontSizePt=9.0,
        geometry=RectGeometry(x=20, y=10, width=500, height=15),
    )
    edition.pages.append(page2)

    # 4a. Case A: Mismatched jump (jumps to non-existent Page 5)
    page1.stories[0].isContinued = True
    page1.stories[0].continuedToPage = 5
    page1.stories[0].jumpBlock = RenderedTextBlock(
        id="jump_0",
        role="jump",
        text="5వ పేజీ తరువాయి",
        fontFamily="Noto Sans Telugu",
        fontSizePt=9.0,
        geometry=RectGeometry(x=20, y=200, width=100, height=15),
    )

    snapshot_bad = create_production_snapshot(edition, blueprint, batch)
    results_bad = DeterministicPreflightAuditor.audit_snapshot(snapshot_bad)
    jump_rule_bad = next(r for r in results_bad if r.ruleId == "CONTINUATION_INTEGRITY")
    assert jump_rule_bad.status == "FAILED"

    # 4b. Case B: Matched jump (jumps to Page 2, Page 2 has continuedFromPage = 1)
    page1.stories[0].continuedToPage = 2
    page1.stories[0].jumpBlock.text = "2వ పేజీ తరువాయి"
    page2.stories[0].continuedFromPage = 1
    page2.stories[0].headlineBlock.text = "మొదటి పేజీ తరువాయి - ప్రజా సంక్షేమ పథకాలు"

    snapshot_good = create_production_snapshot(edition, blueprint, batch)
    results_good = DeterministicPreflightAuditor.audit_snapshot(snapshot_good)
    jump_rule_good = next(r for r in results_good if r.ruleId == "CONTINUATION_INTEGRITY")
    assert jump_rule_good.status == "PASSED"


def test_preflight_page_geometry_and_bleed():
    """Test 5: Elements within printable bounds pass; out-of-bounds elements fail and route to step2_blueprint."""
    edition, blueprint, batch = build_test_edition()
    p = edition.pages[0]

    # Mutate a story to stick out beyond page height + bleed
    p.stories[1].geometry.y = p.heightPt + 50.0

    snapshot = create_production_snapshot(edition, blueprint, batch)
    results = DeterministicPreflightAuditor.audit_snapshot(snapshot)

    bounds_rule = next(r for r in results if r.ruleId == "BOUNDS_CONTAINMENT")
    assert bounds_rule.status == "FAILED"
    assert bounds_rule.severity == PreflightSeverity.MANDATORY
    assert bounds_rule.responsibleStage == DefectResponsibleStage.STEP2_BLUEPRINT


def test_preflight_box_collision_detection():
    """Test 6: Sweep-line box collision detects overlapping stories and routes to step2_blueprint."""
    edition, blueprint, batch = build_test_edition()
    p = edition.pages[0]

    # Force story 1 and story 2 to have identical colliding coordinates
    p.stories[1].geometry = RectGeometry(x=100, y=100, width=300, height=200)
    p.stories[2].geometry = RectGeometry(x=150, y=120, width=300, height=200)

    snapshot = create_production_snapshot(edition, blueprint, batch)
    results = DeterministicPreflightAuditor.audit_snapshot(snapshot)

    collision_rule = next(r for r in results if r.ruleId == "ZERO_COLLISIONS")
    assert collision_rule.status == "FAILED"
    assert collision_rule.responsibleStage == DefectResponsibleStage.STEP2_BLUEPRINT


def test_preflight_telugu_glyph_and_conjunct_integrity():
    """Test 7: Detects tofu character U+FFFD and orphaned viramas, passes clean Telugu."""
    edition, blueprint, batch = build_test_edition()

    # 7a. Clean edition passes
    snapshot_clean = create_production_snapshot(edition, blueprint, batch)
    results_clean = DeterministicPreflightAuditor.audit_snapshot(snapshot_clean)
    glyph_rule_clean = next(r for r in results_clean if r.ruleId == "TELUGU_GLYPH_INTEGRITY")
    assert glyph_rule_clean.status == "PASSED"

    # 7b. Corrupted edition with U+FFFD
    edition.pages[0].stories[0].headlineBlock.text = "ప్రజా సంక్షేమ \ufffd పథకాలు"
    snapshot_tofu = create_production_snapshot(edition, blueprint, batch)
    results_tofu = DeterministicPreflightAuditor.audit_snapshot(snapshot_tofu)
    glyph_rule_tofu = next(r for r in results_tofu if r.ruleId == "TELUGU_GLYPH_INTEGRITY")
    assert glyph_rule_tofu.status == "FAILED"

    # 7c. Corrupted edition with orphaned virama
    edition.pages[0].stories[0].headlineBlock.text = "ప్రజా \u0c4dసంక్షేమ పథకాలు"
    snapshot_virama = create_production_snapshot(edition, blueprint, batch)
    results_virama = DeterministicPreflightAuditor.audit_snapshot(snapshot_virama)
    glyph_rule_virama = next(r for r in results_virama if r.ruleId == "TELUGU_GLYPH_INTEGRITY")
    assert glyph_rule_virama.status == "FAILED"


def test_preflight_image_dpi_prepress_gates():
    """Test 8: Prepress DPI thresholding across print web offset, high res, and digital."""
    edition, blueprint, batch = build_test_edition(num_stories=2, target_dpi=130.0)
    # Story 0 has image with 130 DPI

    # 8a. Under 150 DPI fails Print Web Offset
    snapshot = create_production_snapshot(edition, blueprint, batch, prepress_target=PrepressTarget.PRINT_WEB_OFFSET)
    results = DeterministicPreflightAuditor.audit_snapshot(snapshot, prepress_target=PrepressTarget.PRINT_WEB_OFFSET)
    dpi_rule = next(r for r in results if r.ruleId == "IMAGE_DPI_COMPLIANCE")
    assert dpi_rule.status == "FAILED"
    assert dpi_rule.severity == PreflightSeverity.MANDATORY

    # 8b. 130 DPI passes Digital e-paper (threshold >= 72 DPI)
    results_digital = DeterministicPreflightAuditor.audit_snapshot(snapshot, prepress_target=PrepressTarget.DIGITAL_EPAPER)
    dpi_rule_dig = next(r for r in results_digital if r.ruleId == "IMAGE_DPI_COMPLIANCE")
    assert dpi_rule_dig.status == "PASSED"


def test_preflight_image_aspect_ratio_preservation():
    """Test 9: Verifies zero image distortion; flags aspect ratio deviation > 1.5%."""
    edition, blueprint, batch = build_test_edition(num_stories=2)
    ib = edition.pages[0].stories[0].imageBlock
    assert ib is not None

    # Natural aspect is 1200 / 675 = 1.778
    # Force box to be tall portrait (width 200, height 400 => aspect 0.5) with 'cover'
    ib.fitMode = "cover"
    ib.geometry.width = 200.0
    ib.geometry.height = 400.0

    snapshot = create_production_snapshot(edition, blueprint, batch)
    results = DeterministicPreflightAuditor.audit_snapshot(snapshot)
    aspect_rule = next(r for r in results if r.ruleId == "IMAGE_ASPECT_PRESERVATION")
    assert aspect_rule.status == "FAILED"


def test_export_deliverable_generation_pymupdf():
    """Test 10: PyMuPDF generates Print PDF, Digital PDF, raster page images, and E-paper manifest."""
    edition, blueprint, batch = build_test_edition(num_stories=3)
    snapshot = create_production_snapshot(edition, blueprint, batch)

    with tempfile.TemporaryDirectory() as tmpdir:
        deliverables = ProductionExportEngine.generate_all_deliverables(
            snapshot=snapshot,
            output_dir=tmpdir,
            include_digital_pdf=True,
            include_epaper_archive=True,
        )

        assert len(deliverables) >= 4  # print_pdf, digital_pdf, page_image, epaper_manifest

        file_types = {d.fileType for d in deliverables}
        assert "print_pdf" in file_types
        assert "digital_pdf" in file_types
        assert "page_image" in file_types
        assert "epaper_manifest" in file_types

        for d in deliverables:
            assert os.path.exists(d.filePath)
            assert d.fileSizeBytes > 0
            assert len(d.checksumSha256) == 64


def test_export_inspection_and_fidelity_verification():
    """Test 11: Post-Export Inspection verifies page count, boxes, fonts, and text fidelity."""
    edition, blueprint, batch = build_test_edition(num_stories=3)
    snapshot = create_production_snapshot(edition, blueprint, batch)

    with tempfile.TemporaryDirectory() as tmpdir:
        deliverables = ProductionExportEngine.generate_all_deliverables(
            snapshot=snapshot,
            output_dir=tmpdir,
        )
        print_asset = next(d for d in deliverables if d.fileType == "print_pdf")

        report = PostExportInspector.inspect_exported_pdf(
            pdf_path=print_asset.filePath,
            snapshot=snapshot,
        )

        assert report.pdfPageCount == len(snapshot.edition.pages)
        assert report.mediaBoxMatches is True
        assert report.unembeddedFontsCount == 0
        assert report.textFidelityScore >= 0.90
        assert report.rasterMaeVsStep4 < 0.05
        assert report.fidelityVerified is True


def test_production_delivery_gate_approval_and_rejection():
    """Test 12: Delivery Gate evaluates hard gate H = prod(h_i) and releases deliverables only on approval."""
    # 12a. Case A: Clean valid edition passes delivery gate
    edition, blueprint, batch = build_test_edition(num_stories=3, target_dpi=220.0)
    with tempfile.TemporaryDirectory() as tmpdir:
        report = execute_preflight_and_export(
            edition=edition,
            blueprint=blueprint,
            source_analysis=batch,
            output_dir=tmpdir,
        )

        assert report.isDeliveryApproved is True
        assert report.hardGateProduct == 1
        assert report.deliveryStatus == DeliveryStatus.APPROVED_FOR_PRINT
        assert report.productionQualityScore >= 90.0
        assert len(report.deliverables) >= 4
        # Download links unlocked
        assert report.deliverables[0].downloadUrl is not None
        assert report.errorRouting.isRerouteRequired is False

    # 12b. Case B: Defective edition with missing story is strictly rejected (H = 0)
    edition_bad, blueprint_bad, batch_bad = build_test_edition(num_stories=3)
    # Remove story 0 from pages to create missing story failure
    edition_bad.pages[0].stories = [s for s in edition_bad.pages[0].stories if s.storyId != "story_0"]

    with tempfile.TemporaryDirectory() as tmpdir:
        report_bad = execute_preflight_and_export(
            edition=edition_bad,
            blueprint=blueprint_bad,
            source_analysis=batch_bad,
            output_dir=tmpdir,
        )

        assert report_bad.isDeliveryApproved is False
        assert report_bad.hardGateProduct == 0
        assert report_bad.deliveryStatus == DeliveryStatus.REJECTED
        # Download URLs withheld
        for d in report_bad.deliverables:
            assert d.downloadUrl is None
        assert report_bad.errorRouting.isRerouteRequired is True
        assert report_bad.errorRouting.targetStage == DefectResponsibleStage.STEP3_RENDER
        assert report_bad.errorRouting.contentPreservationGuarantee is True
