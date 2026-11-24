"""Security services — encryption at rest for sensitive credentials and API keys."""

from __future__ import annotations
import base64
import hashlib
import logging
from typing import Optional
from cryptography.fernet import Fernet, InvalidToken

from app.config import settings

logger = logging.getLogger("pars_fortuna.security")

# Prefix to identify encrypted tokens deterministically
ENCRYPTED_PREFIX = "enc:v1:"


def _get_fernet_key() -> bytes:
    """Derive a stable 32-byte URL-safe base64 Fernet key from settings.secret_key."""
    raw_secret = getattr(settings, "secret_key", "pars-fortuna-default-encryption-secret")
    digest = hashlib.sha256(raw_secret.encode("utf-8")).digest()
    return base64.urlsafe_b64encode(digest)


def encrypt_secret(plaintext: Optional[str]) -> Optional[str]:
    """
    Encrypt a plaintext secret (such as an API key) at rest.
    Returns None if plaintext is None or empty.
    If already encrypted with ENCRYPTED_PREFIX, returns as-is.
    """
    if not plaintext or not plaintext.strip():
        return None

    clean = plaintext.strip()
    if clean.startswith(ENCRYPTED_PREFIX):
        return clean

    try:
        fernet = Fernet(_get_fernet_key())
        token = fernet.encrypt(clean.encode("utf-8")).decode("utf-8")
        return f"{ENCRYPTED_PREFIX}{token}"
    except Exception as e:
        logger.error(f"Failed to encrypt secret: {e}")
        return clean  # Fallback to avoid dropping user data


def decrypt_secret(ciphertext: Optional[str]) -> Optional[str]:
    """
    Decrypt an encrypted secret at rest.
    Returns None if ciphertext is None or empty.
    If the string is plaintext (e.g. legacy database records without ENCRYPTED_PREFIX),
    returns it directly for backward compatibility.
    """
    if not ciphertext or not ciphertext.strip():
        return None

    clean = ciphertext.strip()
    if not clean.startswith(ENCRYPTED_PREFIX):
        # Plaintext legacy record
        return clean

    raw_token = clean[len(ENCRYPTED_PREFIX):]
    try:
        fernet = Fernet(_get_fernet_key())
        decrypted = fernet.decrypt(raw_token.encode("utf-8")).decode("utf-8")
        return decrypted
    except (InvalidToken, Exception) as e:
        logger.warning(f"Could not decrypt secret (possible invalid key): {e}")
        return clean


def mask_secret(secret: Optional[str]) -> str:
    """
    Mask a secret for safe client display (e.g., 'sk-1••••••••cdef' or '••••••••').
    Transparently decrypts encrypted values first if necessary.
    """
    if not secret or not secret.strip():
        return ""

    decrypted = decrypt_secret(secret)
    if not decrypted:
        return ""

    decrypted = decrypted.strip()
    if len(decrypted) <= 8:
        return "••••••••"

    prefix = decrypted[:4]
    suffix = decrypted[-4:]
    return f"{prefix}••••••••{suffix}"


def is_masked_secret(value: Optional[str]) -> bool:
    """Check if a string is a masked representation from UI submission."""
    if not value or not isinstance(value, str):
        return False
    return "••••" in value or "..." in value
