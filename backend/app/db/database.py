from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.config import settings

from .migrate import apply_migrations

if not settings.database_url.startswith("postgresql"):
    raise ValueError(
        "PostgreSQL database URL is required (e.g. postgresql+asyncpg://user:pass@host:5432/newsdesk). "
        f"Got: {settings.database_url!r}"
    )

engine = create_async_engine(
    settings.database_url,
    pool_pre_ping=True,
    # Connection poolers (Supabase, PgBouncer) don't support asyncpg's cached prepared statements.
    connect_args={"statement_cache_size": 0},
    pool_size=10,
    max_overflow=10,
)
Session = async_sessionmaker(engine, expire_on_commit=False)


async def init_db() -> None:
    await apply_migrations(engine)
