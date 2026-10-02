import asyncio

from fastapi import APIRouter
from sqlalchemy import func, select

from app.db.database import Session
from app.db.tables import Example, LearnedFile
from app.learning import suggest as learned
from app.learning.learner import export_now, learner
from app.learning.paths import guide_dir, references_dir
from app.learning.train import load
from app.schemas import CATEGORIES, FeedbackIn, PlanRequest

router = APIRouter()

_jobs: set[asyncio.Task] = set()


@router.get("/learning/status")
async def status() -> dict:
    async with Session() as session:
        counts = (await session.execute(
            select(Example.kind, Example.category, func.count()).group_by(Example.kind, Example.category)
        )).all()
        files = (await session.execute(select(LearnedFile.kind, func.count()).group_by(LearnedFile.kind))).all()
        notes = (await session.scalars(select(LearnedFile).where(LearnedFile.note != ""))).all()
    examples: dict[str, dict[str, int]] = {}
    for kind, category, n in counts:
        examples.setdefault(kind, {})[category] = n
    bundle = load()
    return {
        "learner": learner.status(),
        "folders": {"references": str(references_dir()), "guide": str(guide_dir())},
        "files": dict(files),
        "examples": examples,
        "problems": {r.path: r.note for r in notes},
        "training": bundle["report"] if bundle else None,
    }


@router.post("/learning/run")
async def run() -> dict:
    """Learns new files and retrains now (in the background; follow it with /learning/status)."""
    if not learner.busy:
        job = asyncio.create_task(learner.run(retrain=True))
        _jobs.add(job)
        job.add_done_callback(_jobs.discard)
    return {"started": True, "learner": learner.status()}


@router.post("/learning/suggest")
async def suggest(req: PlanRequest) -> dict:
    return await learned.suggest(req.news)


@router.post("/learning/feedback")
async def feedback(item: FeedbackIn) -> dict:
    category = item.category if item.category in CATEGORIES else "general"
    async with Session() as session:
        row = Example(
            kind="feedback", category=category, category_known=item.category in CATEGORIES, text=item.text,
            data={"headline": item.headline, "importance": item.importance, "previous_category": item.previous_category},
        )
        session.add(row)
        await session.commit()
    learner.pending_feedback += 1
    learner.wake()
    return {"id": row.id}


@router.post("/learning/export")
async def export() -> dict:
    return await export_now()
