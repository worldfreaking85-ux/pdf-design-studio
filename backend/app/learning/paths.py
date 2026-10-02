from pathlib import Path

from app.config import settings

BACKEND = Path(__file__).resolve().parents[2]
PROJECT = BACKEND.parent
LEARNED = BACKEND / "learned"
PAGES = LEARNED / "pages"
MODELS = LEARNED / "models.joblib"
FINETUNE = LEARNED / "finetune"


def references_dir() -> Path:
    return Path(settings.references_dir) if settings.references_dir else PROJECT / "references"


def guide_dir() -> Path:
    return Path(settings.guide_dir) if settings.guide_dir else PROJECT / "guide"


def key(path: Path) -> str:
    """How a file is stored in the database: relative to the project folder when inside it."""
    try:
        return path.resolve().relative_to(PROJECT).as_posix()
    except ValueError:
        return path.resolve().as_posix()
