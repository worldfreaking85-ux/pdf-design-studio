"""
PaddleOCR — free, runs on this computer: Telugu + English text and page blocks
(titles, text, images, captions) from a page image. It needs Python 3.13, so it runs
as a helper process in its own environment (setup: ocr_worker/requirements.txt);
the helper stays loaded between pages and exits by itself when idle.
"""
import asyncio
import json
import os
import subprocess
import tempfile
import threading
from pathlib import Path
from typing import Any

from app.config import settings

BACKEND = Path(__file__).resolve().parents[2]
WORKER = BACKEND / "ocr_worker" / "worker.py"
LOG = BACKEND / "ocr_worker.log"
# The first page also loads the models (and the very first time downloads them).
PAGE_TIMEOUT = 900
SUFFIX = {"image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp"}


def _python() -> Path:
    if settings.paddle_python:
        return Path(settings.paddle_python)
    return BACKEND / ".venv-ocr" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def available() -> bool:
    return _python().is_file() and WORKER.is_file()


class _Helper:
    def __init__(self) -> None:
        self._proc: subprocess.Popen[bytes] | None = None
        self._lock = threading.Lock()
        self._next_id = 0

    def _start(self) -> subprocess.Popen[bytes]:
        env = {**os.environ, "PYTHONIOENCODING": "utf-8", "PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK": "True"}
        with open(LOG, "ab") as log:
            return subprocess.Popen(
                [str(_python()), str(WORKER)],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=log,
                cwd=BACKEND,
                env=env,
                # Below normal priority: background learning reads many pages and must not slow the editor.
                creationflags=subprocess.CREATE_NO_WINDOW | subprocess.BELOW_NORMAL_PRIORITY_CLASS if os.name == "nt" else 0,
            )

    def parse(self, path: str) -> dict[str, Any]:
        with self._lock:
            if self._proc is None or self._proc.poll() is not None:
                self._proc = self._start()
            proc = self._proc
            assert proc.stdin and proc.stdout
            self._next_id += 1
            proc.stdin.write((json.dumps({"id": self._next_id, "path": path}) + "\n").encode())
            proc.stdin.flush()
            timer = threading.Timer(PAGE_TIMEOUT, proc.kill)
            timer.start()
            try:
                line = proc.stdout.readline()
            finally:
                timer.cancel()
            if not line:
                self._proc = None
                raise RuntimeError(f"PaddleOCR stopped while reading the page (details in {LOG.name})")
            reply = json.loads(line)
            if reply.get("id") != self._next_id:
                proc.kill()
                self._proc = None
                raise RuntimeError("PaddleOCR answered out of order")
            if "error" in reply:
                raise RuntimeError(f"PaddleOCR: {reply['error']}")
            return reply["result"]

    def close(self) -> None:
        proc, self._proc = self._proc, None
        if proc and proc.poll() is None:
            try:
                assert proc.stdin
                proc.stdin.close()
                proc.wait(5)
            except (OSError, subprocess.TimeoutExpired):
                proc.kill()


_helper = _Helper()


async def parse(data: bytes, mime: str) -> dict[str, Any]:
    """{"width", "height", "blocks": [{"label", "box" (fractions 0-1), "text", "order"}], "markdown"}"""
    if not available():
        raise LookupError("PaddleOCR is not installed (see ocr_worker/requirements.txt)")
    fd, path = tempfile.mkstemp(suffix=SUFFIX.get(mime, ".png"), prefix="nd-page-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        return await asyncio.to_thread(_helper.parse, path)
    finally:
        os.unlink(path)


def close() -> None:
    _helper.close()
