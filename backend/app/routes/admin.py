"""
Admin over HTTP (for a future settings page): store API keys and choose model names.
Every request needs `Authorization: Bearer <ND_ADMIN_TOKEN>`; with no token set these routes don't exist.
From the command line, `python -m app.manage` does the same.
"""
import hmac

from fastapi import APIRouter, Depends, Header, HTTPException

from app.catalog import catalog
from app.config import settings
from app.db import keystore
from app.schemas import KeyIn, ModelPatch


def require_admin(authorization: str = Header("")) -> None:
    if not settings.admin_token:
        raise HTTPException(404)
    if not hmac.compare_digest(authorization.encode(), f"Bearer {settings.admin_token}".encode()):
        raise HTTPException(401, "Wrong admin token")


router = APIRouter(prefix="/admin", dependencies=[Depends(require_admin)])


@router.get("/keys")
async def list_keys() -> list[dict]:
    """Which companies have a key (the keys themselves are never sent back)."""
    return [
        {"provider": p, "set": updated is not None, "updated_at": updated.isoformat() if updated else None}
        for p, updated in await keystore.list_keys()
    ]


@router.put("/keys/{provider}")
async def set_key(provider: str, body: KeyIn) -> dict:
    try:
        await keystore.set_key(provider, body.key)
    except ValueError as e:
        raise HTTPException(404, str(e)) from e
    except RuntimeError as e:
        raise HTTPException(500, str(e)) from e
    await catalog.reload()
    return {"provider": provider, "set": True}


@router.delete("/keys/{provider}")
async def delete_key(provider: str) -> dict:
    try:
        await keystore.delete_key(provider)
    except ValueError as e:
        raise HTTPException(404, str(e)) from e
    await catalog.reload()
    return {"provider": provider, "set": False}


@router.get("/models")
async def list_all_models() -> list[dict]:
    return [
        {"key": m.key, "label": m.label, "provider": m.provider, "model_id": m.model_id, "enabled": m.enabled,
         "in_picker": m.in_picker, "ready": catalog.ready(m)}
        for m in catalog.models.values()
    ]


@router.patch("/models/{key}")
async def update_model(key: str, body: ModelPatch) -> dict:
    """E.g. {"model_id": "<company's model name>"} when a new model version is released."""
    try:
        await keystore.update_model(key, **body.model_dump(exclude_none=True))
    except LookupError as e:
        raise HTTPException(404, str(e)) from e
    await catalog.reload()
    m = catalog.models[key]
    return {"key": key, "model_id": m.model_id, "enabled": m.enabled, "ready": catalog.ready(m)}
