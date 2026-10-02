"""Encrypts API keys before they go into the database."""
import base64
import hashlib

from cryptography.fernet import Fernet

from app.config import settings


def _fernet() -> Fernet:
    if not settings.secret_key:
        raise RuntimeError("Set ND_SECRET_KEY in backend/.env before saving API keys")
    return Fernet(base64.urlsafe_b64encode(hashlib.sha256(settings.secret_key.encode()).digest()))


def encrypt(text: str) -> bytes:
    return _fernet().encrypt(text.encode())


def decrypt(token: bytes) -> str:
    return _fernet().decrypt(token).decode()
