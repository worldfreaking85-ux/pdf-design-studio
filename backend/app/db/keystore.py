"""API keys (encrypted) and model settings in the database — used by the admin routes and `python -m app.manage`."""
from datetime import datetime

from sqlalchemy import select

from .crypto import encrypt
from .database import Session
from .tables import AiModel, ApiKey

PROVIDERS = ("openai", "anthropic", "gemini", "mistral")
MODEL_FIELDS = {"model_id", "label", "hint", "enabled", "sort"}


def check_provider(provider: str) -> None:
    if provider not in PROVIDERS:
        raise ValueError(f"Unknown company '{provider}'; use one of: {', '.join(PROVIDERS)}")


async def list_keys() -> list[tuple[str, datetime | None]]:
    """(provider, last updated) for every provider; None = no key saved. Keys themselves are never returned."""
    async with Session() as session:
        rows = {k.provider: k.updated_at for k in (await session.scalars(select(ApiKey))).all()}
    return [(p, rows.get(p)) for p in PROVIDERS]


def single_copy(key: str) -> str:
    """The key once, if it was pasted several times in a row (hidden prompts show nothing, so people paste again)."""
    key = "".join(key.split())
    for n in range(len(key) // 20, 1, -1):
        if len(key) % n == 0 and key == key[: len(key) // n] * n:
            return key[: len(key) // n]
    return key


async def set_key(provider: str, key: str) -> None:
    check_provider(provider)
    secret = encrypt(single_copy(key))
    async with Session() as session:
        row = await session.get(ApiKey, provider)
        if row:
            row.secret = secret
        else:
            session.add(ApiKey(provider=provider, secret=secret))
        await session.commit()


async def delete_key(provider: str) -> None:
    check_provider(provider)
    async with Session() as session:
        if row := await session.get(ApiKey, provider):
            await session.delete(row)
            await session.commit()


async def list_models() -> list[AiModel]:
    async with Session() as session:
        return list((await session.scalars(select(AiModel).order_by(AiModel.sort))).all())


async def update_model(key: str, **fields: object) -> None:
    unknown = set(fields) - MODEL_FIELDS
    if unknown:
        raise ValueError(f"Cannot change {', '.join(sorted(unknown))}")
    async with Session() as session:
        row = await session.get(AiModel, key)
        if not row:
            raise LookupError(f"Unknown model '{key}'")
        for name, value in fields.items():
            setattr(row, name, value.strip() if isinstance(value, str) else value)
        await session.commit()
