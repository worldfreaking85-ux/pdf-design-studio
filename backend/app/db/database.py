from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.config import settings

from .tables import Base

POSTGRES = settings.database_url.startswith("postgresql")

engine = create_async_engine(
    settings.database_url,
    pool_pre_ping=True,
    # Connection poolers (Supabase, PgBouncer) don't support asyncpg's cached prepared statements.
    connect_args={"statement_cache_size": 0} if POSTGRES else {},
    **({"pool_size": 10, "max_overflow": 10} if POSTGRES else {}),
)
Session = async_sessionmaker(engine, expire_on_commit=False)


async def init_db() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
