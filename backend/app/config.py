"""
Server settings from backend/.env (all prefixed ND_). Only what cannot live in the
database is here; API keys and model names are stored in the database (`python -m app.manage`).
"""
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

_ENV_FILE = Path(__file__).resolve().parent.parent / ".env"

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(_ENV_FILE, ".env"), env_prefix="ND_", extra="ignore")

    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/newsdesk"
    supabase_url: str = "https://ekgiqnpxnregupaozdkn.supabase.co"
    supabase_anon_key: str = "sb_publishable_0ffNrsV5BQLPgpk_irbzvw_NzzLWWZZ"
    secret_key: str = ""
    admin_token: str = ""
    host: str = "0.0.0.0"
    port: int = 8765
    public_url: str = ""
    fake_llm: bool = False
    layout_weights: str = ""
    paddle_python: str = ""
    request_timeout: float = 90.0
    # Learning from references/ and guide/ (default: the folders next to backend/).
    references_dir: str = ""
    guide_dir: str = ""
    learn_auto: bool = True  # watch the folders and learn new files while the server runs
    learn_interval: int = 60  # seconds between folder checks
    learn_vision: bool = True  # also ask a vision model to describe each page's style (uses AI credits)
    learn_max_pages: int = 0  # pages read per PDF; 0 = all
    # Embeddings for finding similar examples: auto (Gemini, else OpenAI), off, or provider:model.
    embed_model: str = "auto"


settings = Settings()
