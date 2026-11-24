"""Redis-based embedding cache.

Cache key format: emb:{provider}:{model}:{text_hash}
TTL: 7 days by default (embeddings rarely change for same text+model).
"""

from __future__ import annotations
import json
import hashlib
import logging
from typing import Optional

import redis.asyncio as aioredis

logger = logging.getLogger(__name__)

DEFAULT_TTL = 7 * 24 * 3600  # 7 days


class EmbeddingCache:
    """Redis-backed cache for embedding vectors."""

    def __init__(self, redis_client: aioredis.Redis, ttl: int = DEFAULT_TTL):
        self._redis = redis_client
        self._ttl = ttl
        self._hits = 0
        self._misses = 0

    def _cache_key(self, provider: str, model: str, text: str) -> str:
        """Generate cache key from provider, model, and text hash."""
        text_hash = hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]
        return f"emb:{provider}:{model}:{text_hash}"

    async def get(
        self, provider: str, model: str, text: str
    ) -> Optional[list[float]]:
        """Get cached embedding vector, or None if not cached."""
        key = self._cache_key(provider, model, text)
        try:
            cached = await self._redis.get(key)
            if cached:
                self._hits += 1
                return json.loads(cached)
            self._misses += 1
            return None
        except Exception as e:
            logger.warning(f"Embedding cache get error: {e}")
            self._misses += 1
            return None

    async def put(
        self, provider: str, model: str, text: str, embedding: list[float]
    ) -> None:
        """Store embedding vector in cache."""
        key = self._cache_key(provider, model, text)
        try:
            await self._redis.setex(
                key, self._ttl, json.dumps(embedding)
            )
        except Exception as e:
            logger.warning(f"Embedding cache put error: {e}")

    async def get_batch(
        self, provider: str, model: str, texts: list[str]
    ) -> tuple[list[Optional[list[float]]], list[int]]:
        """
        Get cached embeddings for a batch of texts.

        Returns:
            Tuple of:
            - List of embeddings (None for cache misses)
            - List of indices that had cache misses (need computation)
        """
        results: list[Optional[list[float]]] = []
        miss_indices: list[int] = []

        keys = [self._cache_key(provider, model, t) for t in texts]

        try:
            cached_values = await self._redis.mget(keys)
            for i, val in enumerate(cached_values):
                if val is not None:
                    results.append(json.loads(val))
                    self._hits += 1
                else:
                    results.append(None)
                    miss_indices.append(i)
                    self._misses += 1
        except Exception as e:
            logger.warning(f"Embedding cache batch get error: {e}")
            results = [None] * len(texts)
            miss_indices = list(range(len(texts)))
            self._misses += len(texts)

        return results, miss_indices

    async def put_batch(
        self,
        provider: str,
        model: str,
        texts: list[str],
        embeddings: list[list[float]],
    ) -> None:
        """Store multiple embeddings in cache using pipeline."""
        try:
            pipe = self._redis.pipeline()
            for text, embedding in zip(texts, embeddings):
                key = self._cache_key(provider, model, text)
                pipe.setex(key, self._ttl, json.dumps(embedding))
            await pipe.execute()
        except Exception as e:
            logger.warning(f"Embedding cache batch put error: {e}")

    @property
    def stats(self) -> dict:
        """Return cache hit/miss stats."""
        total = self._hits + self._misses
        return {
            "hits": self._hits,
            "misses": self._misses,
            "total": total,
            "hitRate": round(self._hits / total, 4) if total > 0 else 0,
        }

    async def clear(self, provider: str = "*", model: str = "*") -> int:
        """Clear cached embeddings matching pattern."""
        pattern = f"emb:{provider}:{model}:*"
        try:
            keys = []
            async for key in self._redis.scan_iter(match=pattern, count=500):
                keys.append(key)
            if keys:
                await self._redis.delete(*keys)
            return len(keys)
        except Exception as e:
            logger.warning(f"Embedding cache clear error: {e}")
            return 0
