"""PostgreSQL migration runner using SQL files in backend/db/migrations."""
import asyncio
from pathlib import Path

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine

MIGRATIONS_DIR = Path(__file__).resolve().parents[2] / "db" / "migrations"


def _split_sql_statements(sql: str) -> list[str]:
    statements: list[str] = []
    for chunk in sql.split(";"):
        lines = [line for line in chunk.splitlines() if line.strip() and not line.strip().startswith("--")]
        stmt = "\n".join(lines).strip()
        if stmt:
            statements.append(stmt)
    return statements


async def apply_migrations(engine: AsyncEngine) -> list[str]:
    """Apply pending SQL migrations in sorted order and return applied versions."""
    applied_now: list[str] = []
    if not MIGRATIONS_DIR.exists():
        return applied_now

    async with engine.begin() as conn:
        await conn.execute(
            text(
                """
                CREATE TABLE IF NOT EXISTS schema_migrations (
                    version VARCHAR(120) PRIMARY KEY,
                    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
                """
            )
        )
        rows = await conn.execute(text("SELECT version FROM schema_migrations"))
        applied = {row[0] for row in rows.fetchall()}

        for path in sorted(MIGRATIONS_DIR.glob("*.sql")):
            version = path.stem
            if version in applied:
                continue
            sql = path.read_text(encoding="utf-8")
            for stmt in _split_sql_statements(sql):
                await conn.execute(text(stmt))
            await conn.execute(
                text("INSERT INTO schema_migrations (version) VALUES (:version)"),
                {"version": version},
            )
            applied_now.append(version)

    return applied_now


async def _main() -> None:
    from .database import engine

    try:
        applied = await apply_migrations(engine)
        if applied:
            print("Applied migrations:", ", ".join(applied))
        else:
            print("Database is up to date.")
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(_main())
