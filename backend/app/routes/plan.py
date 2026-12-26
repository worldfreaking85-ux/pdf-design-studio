from typing import Any
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.agents.editor import plan_page
from app.composition_renderer import (
    EditionCapacityError,
    RenderedEdition,
    render_edition_from_blueprint,
)
from app.design_engine import DesignBlueprint, build_design_blueprint_from_batch
from app.editorial_analysis import EditorialAnalysisBatch, analyze_news_batch
from app.schemas import PagePlan, PlanRequest
from app.visual_critic import (
    QualityEvaluationReport,
    evaluate_and_refine_edition,
)
from app.preflight_export import (
    PrepressTarget,
    ProductionDeliveryReport,
    PreflightCheckResult,
    DeterministicPreflightAuditor,
    create_production_snapshot,
    execute_preflight_and_export,
)

router = APIRouter()


class AnalyzeBatchRequest(BaseModel):
    news: list[dict[str, Any]]
    images: list[dict[str, Any]] = []
    target_region: str = "Telangana"
    page_count_target: int = 1


class DesignBlueprintRequest(BaseModel):
    news: list[dict[str, Any]]
    images: list[dict[str, Any]] = []
    target_region: str = "Telangana"
    page_count_target: int = 1
    page_preset: str = "broadsheet"
    publication_name: str = "NewsDesk Telugu"


class RenderBlueprintRequest(BaseModel):
    blueprint: DesignBlueprint
    publication_key: str = "standard_telugu_daily"
    date_str: str = "18 అక్టోబర్ 2026"


class RenderEditionRequest(BaseModel):
    page_count_target: int = Field(12, ge=1, le=12)
    news: list[dict[str, Any]]
    images: list[dict[str, Any]] = []
    target_region: str = "Telangana"
    page_preset: str = "broadsheet"
    publication_key: str = "standard_telugu_daily"
    date_str: str = "18 అక్టోబర్ 2026"


class EvaluateQualityRequest(BaseModel):
    edition: RenderedEdition
    blueprint: DesignBlueprint
    publication_key: str = "standard_telugu_daily"


class ProduceEditionRequest(BaseModel):
    page_count_target: int = Field(12, ge=1, le=12)
    news: list[dict[str, Any]]
    images: list[dict[str, Any]] = []
    target_region: str = "Telangana"
    page_preset: str = "broadsheet"
    publication_key: str = "standard_telugu_daily"
    date_str: str = "18 అక్టోబర్ 2026"


@router.post("/plan")
async def plan(req: PlanRequest) -> PagePlan:
    """News batch → importance, category, headline, summary, related stories and the lead."""
    return await plan_page(req)


@router.post("/analyze-batch")
async def analyze_batch(req: AnalyzeBatchRequest) -> EditorialAnalysisBatch:
    """Step 1: Intelligent Multilingual News and Image Analysis pipeline for Step 2 design."""
    return analyze_news_batch(
        news_items=req.news,
        images_meta=req.images,
        target_region=req.target_region,
        page_count_target=req.page_count_target,
    )


@router.post("/design-blueprint")
async def create_design_blueprint(req: DesignBlueprintRequest) -> DesignBlueprint:
    """
    Step 2 End-to-End Pipeline:
    Runs Step 1 editorial analysis on input news + images, then generates an optimized,
    machine-readable DesignBlueprint (schemaVersion: '1.0') for the Step 3 renderer.
    """
    batch = analyze_news_batch(
        news_items=req.news,
        images_meta=req.images,
        target_region=req.target_region,
        page_count_target=req.page_count_target,
    )
    return build_design_blueprint_from_batch(
        batch=batch,
        preset_key=req.page_preset,
        publication_name=req.publication_name,
    )


@router.post("/design-blueprint-from-analysis")
async def design_blueprint_from_analysis(
    batch: EditorialAnalysisBatch,
    page_preset: str = "broadsheet",
    publication_name: str = "NewsDesk Telugu",
) -> DesignBlueprint:
    """Generates DesignBlueprint directly from an existing Step 1 EditorialAnalysisBatch."""
    return build_design_blueprint_from_batch(
        batch=batch,
        preset_key=page_preset,
        publication_name=publication_name,
    )


@router.post("/render-blueprint")
async def render_blueprint(req: RenderBlueprintRequest) -> RenderedEdition:
    """
    Step 3: Converts Step 2 DesignBlueprint into a complete, rendered, multi-page edition
    with real Telugu typography, continuous text flow, pagination, and diagnostic checks.
    """
    return _render_limited(
        12,
        blueprint=req.blueprint,
        publication_key=req.publication_key,
        date_str=req.date_str,
    )


def _render_limited(limit: int, **kwargs: Any) -> RenderedEdition:
    try:
        result = render_edition_from_blueprint(**kwargs)
    except EditionCapacityError as exc:
        raise HTTPException(422, str(exc)) from exc
    if len(result.pages) > limit:
        raise HTTPException(422, f"Need {len(result.pages)} pages, limit is {limit}.")
    return result


@router.post("/render-edition")
async def render_edition(req: RenderEditionRequest) -> RenderedEdition:
    """
    Step 1 -> Step 2 -> Step 3 Unified Production Pipeline:
    Analyzes news/images, optimizes layout geometry into a blueprint, and renders
    the full multi-page Telugu newspaper edition.
    """
    batch = analyze_news_batch(
        news_items=req.news,
        images_meta=req.images,
        target_region=req.target_region,
        page_count_target=req.page_count_target,
    )
    blueprint = build_design_blueprint_from_batch(
        batch=batch,
        preset_key=req.page_preset,
    )
    return _render_limited(
        req.page_count_target,
        blueprint=blueprint,
        publication_key=req.publication_key,
        all_stories_pool=batch.stories,
        date_str=req.date_str,
    )


@router.post("/evaluate-quality")
async def evaluate_quality(req: EvaluateQualityRequest) -> QualityEvaluationReport:
    """
    Step 4: Quality Checker, Visual Critic, and Design Refinement Engine.
    Evaluates rendered output, diagnoses defects, executes closed-loop refinement,
    and returns the best valid edition with review payload.
    """
    return evaluate_and_refine_edition(
        rendered_edition=req.edition,
        blueprint=req.blueprint,
        publication_key=req.publication_key,
    )


@router.post("/produce-edition")
async def produce_edition(req: ProduceEditionRequest) -> QualityEvaluationReport:
    """
    Full Closed-Loop Production Pipeline:
    Step 1 (Analysis) -> Step 2 (Design) -> Step 3 (Render) -> Step 4 (Evaluate & Refine)
    Returns the production-ready edition with full quality audit report.
    """
    # 1. Step 1: News Analysis
    batch = analyze_news_batch(
        news_items=req.news,
        images_meta=req.images,
        target_region=req.target_region,
        page_count_target=req.page_count_target,
    )
    # 2. Step 2: Design Blueprint
    blueprint = build_design_blueprint_from_batch(
        batch=batch,
        preset_key=req.page_preset,
    )
    # 3. Step 3: Composition, Typesetting & Pagination
    rendered = _render_limited(
        req.page_count_target,
        blueprint=blueprint,
        publication_key=req.publication_key,
        all_stories_pool=batch.stories,
        date_str=req.date_str,
    )
    # 4. Step 4: Quality Review & Refinement
    return evaluate_and_refine_edition(
        rendered_edition=rendered,
        blueprint=blueprint,
        analysis_batch=batch,
        publication_key=req.publication_key,
    )


class PreflightCheckRequest(BaseModel):
    edition: RenderedEdition
    blueprint: DesignBlueprint
    prepress_target: str = "print_web_offset"


class PreflightExportRequest(BaseModel):
    edition: RenderedEdition
    blueprint: DesignBlueprint
    prepress_target: str = "print_web_offset"
    evaluation_id: str = "step4-eval-passed"


class FullPipelineRequest(BaseModel):
    page_count_target: int = Field(12, ge=1, le=12)
    news: list[dict[str, Any]]
    images: list[dict[str, Any]] = []
    target_region: str = "Telangana"
    page_preset: str = "broadsheet"
    publication_key: str = "standard_telugu_daily"
    date_str: str = "18 అక్టోబర్ 2026"
    prepress_target: str = "print_web_offset"


@router.post("/preflight-check")
async def preflight_check(req: PreflightCheckRequest) -> list[PreflightCheckResult]:
    """
    Step 5 Early Preflight Audit:
    Audits the edition against deterministic hard rules before initiating PDF rasterization.
    """
    snapshot = create_production_snapshot(
        edition=req.edition,
        blueprint=req.blueprint,
        prepress_target=PrepressTarget(req.prepress_target),
    )
    return DeterministicPreflightAuditor.audit_snapshot(
        snapshot=snapshot,
        prepress_target=PrepressTarget(req.prepress_target),
    )


@router.post("/preflight-export")
async def preflight_export(req: PreflightExportRequest) -> ProductionDeliveryReport:
    """
    Step 5 Production Preflight, Export & Delivery Gate:
    Freezes snapshot -> Audits preflight -> Generates PDF/X & Digital deliverables ->
    Inspects exported PDF fidelity -> Evaluates Hard Delivery Gate (H = 1).
    """
    return execute_preflight_and_export(
        edition=req.edition,
        blueprint=req.blueprint,
        evaluation_id=req.evaluation_id,
        prepress_target=PrepressTarget(req.prepress_target),
    )


@router.post("/full-production-pipeline")
async def full_production_pipeline(req: FullPipelineRequest) -> ProductionDeliveryReport:
    """
    The Definitive End-to-End NewsDesk AI Autonomous Publishing Pipeline:
    Step 1 (News Analysis)
      -> Step 2 (Design Decision Engine)
      -> Step 3 (Composition & Typography)
      -> Step 4 (Visual Critic & Refinement)
      -> Step 5 (Final Preflight, Export & Delivery)
    """
    # 1. Step 1: News & Image Analysis
    batch = analyze_news_batch(
        news_items=req.news,
        images_meta=req.images,
        target_region=req.target_region,
        page_count_target=req.page_count_target,
    )
    # 2. Step 2: Adaptive Design Decision Engine
    blueprint = build_design_blueprint_from_batch(
        batch=batch,
        preset_key=req.page_preset,
    )
    # 3. Step 3: Composition, Typesetting & Pagination
    rendered = _render_limited(
        req.page_count_target,
        blueprint=blueprint,
        publication_key=req.publication_key,
        all_stories_pool=batch.stories,
        date_str=req.date_str,
    )
    # 4. Step 4: Visual Quality Checker & Refinement
    step4_report = evaluate_and_refine_edition(
        rendered_edition=rendered,
        blueprint=blueprint,
        analysis_batch=batch,
        publication_key=req.publication_key,
    )
    # 5. Step 5: Final Preflight, Deliverable Export & Delivery Gate
    return execute_preflight_and_export(
        edition=step4_report.edition,
        blueprint=step4_report.blueprint,
        source_analysis=batch,
        evaluation_id=step4_report.evaluationId,
        prepress_target=PrepressTarget(req.prepress_target),
    )

