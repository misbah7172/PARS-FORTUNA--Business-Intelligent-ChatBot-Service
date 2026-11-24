"""Tests for encryption at rest, secret masking, and backward compatibility."""

import pytest
from app.services.security import (
    encrypt_secret,
    decrypt_secret,
    mask_secret,
    is_masked_secret,
    ENCRYPTED_PREFIX,
)


def test_encryption_and_decryption_cycle():
    """Verify that encrypting and decrypting a key produces the original key."""
    raw_key = "AIzaSyD-1234567890abcdef-secret-key"
    encrypted = encrypt_secret(raw_key)

    assert encrypted is not None
    assert encrypted != raw_key
    assert encrypted.startswith(ENCRYPTED_PREFIX)

    decrypted = decrypt_secret(encrypted)
    assert decrypted == raw_key


def test_idempotent_encryption():
    """Encrypting an already encrypted token does not double-encrypt."""
    raw_key = "sk-proj-test1234567890abcdef"
    encrypted_once = encrypt_secret(raw_key)
    encrypted_twice = encrypt_secret(encrypted_once)

    assert encrypted_once == encrypted_twice
    assert decrypt_secret(encrypted_twice) == raw_key


def test_legacy_plaintext_backward_compatibility():
    """Verify that existing unencrypted database records decrypt transparently."""
    legacy_key = "sk-ant-api03-legacy-unencrypted-key"
    assert decrypt_secret(legacy_key) == legacy_key


def test_empty_and_whitespace_secrets():
    """Verify None and empty/whitespace strings are handled safely."""
    assert encrypt_secret(None) is None
    assert encrypt_secret("") is None
    assert encrypt_secret("   ") is None

    assert decrypt_secret(None) is None
    assert decrypt_secret("") is None
    assert decrypt_secret("   ") is None


def test_mask_secret():
    """Verify secret masking hides internal bytes while keeping boundary hints."""
    long_key = "AIzaSyD-1234567890abcdef-secret-key"
    masked = mask_secret(long_key)
    assert masked == "AIza••••••••-key"
    assert "1234567890" not in masked

    # Masking encrypted secret should decrypt and mask cleanly
    encrypted = encrypt_secret(long_key)
    assert mask_secret(encrypted) == "AIza••••••••-key"

    # Short secret
    short_key = "12345"
    assert mask_secret(short_key) == "••••••••"

    # Empty
    assert mask_secret(None) == ""
    assert mask_secret("") == ""


def test_is_masked_secret():
    """Verify detection of user-submitted masked placeholders."""
    assert is_masked_secret("AIza••••••••-key") is True
    assert is_masked_secret("••••••••") is True
    assert is_masked_secret("sk-...abcd") is True
    assert is_masked_secret("AIzaSyD-1234567890abcdef") is False
    assert is_masked_secret(None) is False
    assert is_masked_secret("") is False
