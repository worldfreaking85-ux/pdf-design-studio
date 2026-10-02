"""
One shared HTTP client for all AI companies. Reusing its open connections
(keep-alive, HTTP/2) skips a new TLS handshake on every call.
"""
import httpx

from app.config import settings

_client: httpx.AsyncClient | None = None


async def open_client() -> None:
    global _client
    _client = httpx.AsyncClient(
        http2=True,
        timeout=httpx.Timeout(settings.request_timeout, connect=5.0),
        limits=httpx.Limits(max_connections=100, max_keepalive_connections=20, keepalive_expiry=120),
    )


async def close_client() -> None:
    if _client:
        await _client.aclose()


def client() -> httpx.AsyncClient:
    if _client is None:
        raise RuntimeError("HTTP client not started")
    return _client
