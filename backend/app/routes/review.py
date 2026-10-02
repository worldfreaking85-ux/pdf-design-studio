from fastapi import APIRouter

from app.agents.reviewer import review_page
from app.schemas import Review, ReviewRequest

router = APIRouter()


@router.post("/review")
async def review(req: ReviewRequest) -> Review:
    """Finished page screenshot → score and the problems a senior designer would fix."""
    return await review_page(req)
