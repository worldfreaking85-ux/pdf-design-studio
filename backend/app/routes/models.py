from fastapi import APIRouter

from app.catalog import catalog

router = APIRouter()


@router.get("/models")
async def list_models() -> list[dict]:
    """Entries for the app's model picker; `available` = API key and model version are set."""
    return catalog.picker()
