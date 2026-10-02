"""Starts the server: `python -m app` (run inside the backend folder)."""
import uvicorn

from app.config import settings

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        http="httptools",
        access_log=False,
        timeout_keep_alive=75,
    )
