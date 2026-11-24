"""Tests for multi-level caching (L1 Exact Cache hashing, L2 Semantic Cache zero-vector guard)."""

import pytest
from unittest.mock import AsyncMock, MagicMock
from app.services.response_cache import (
    ExactCache,
    SemanticCache,
    CachedResponse,
    _query_hash,
)


def test_query_hash_determinism_and_case_insensitivity():
    """Verify exact cache keys are deterministic, case-insensitive, and stripped."""
    h1 = _query_hash("tenant-1", "bot-1", 1, "What is the policy?")
    h2 = _query_hash("tenant-1", "bot-1", 1, "  what is the policy?  ")
    h3 = _query_hash("tenant-1", "bot-1", 1, "different query")
    h4 = _query_hash("tenant-1", "bot-1", 2, "What is the policy?")

    assert h1 == h2
    assert h1 != h3
    assert h1 != h4  # Different config version creates distinct cache key


@pytest.mark.asyncio
async def test_exact_cache_put_and_get():
    """Verify ExactCache get and put interactions."""
    mock_redis = AsyncMock()
    cache = ExactCache(redis_client=mock_redis, ttl=3600)

    # When redis returns None (miss)
    mock_redis.get.return_value = None
    res = await cache.get("tenant-1", "bot-1", 1, "hello")
    assert res is None
    assert cache.misses == 1
    assert cache.hits == 0

    # Put into cache
    await cache.put(
        tenant_id="tenant-1",
        chatbot_id="bot-1",
        config_version=1,
        query="hello",
        content="Hello, how can I assist?",
        model="gpt-4o-mini",
        citations=[],
    )
    mock_redis.setex.assert_called_once()


@pytest.mark.asyncio
async def test_semantic_cache_zero_vector_guard():
    """Verify that zero-vectors (e.g. stub/empty embeddings) are rejected without calling Qdrant search."""
    mock_qdrant = MagicMock()
    cache = SemanticCache(qdrant=mock_qdrant, dimension=768, threshold=0.92)

    # All-zero vector
    zero_vec = [0.0] * 768
    result = await cache.get(
        query_embedding=zero_vec,
        tenant_id="tenant-1",
        chatbot_id="bot-1",
        config_version=1,
    )

    # Must return None and not invoke search on Qdrant
    assert result is None
    mock_qdrant.search.assert_not_called()

    # Empty vector
    res_empty = await cache.get(
        query_embedding=[],
        tenant_id="tenant-1",
        chatbot_id="bot-1",
        config_version=1,
    )
    assert res_empty is None
    mock_qdrant.search.assert_not_called()
