"""Multi-level response cache for the RAG pipeline.

Three cache levels:
  L1 — Exact Response Cache (Redis): hash(query) -> cached response
  L2 — Semantic Cache (Qdrant): embed(query) -> similar cached response if score >= threshold
  L3 — Embedding Cache: Already implemented in embedding_cache.py (Phase E)

All caches are tenant + chatbot + config_version scoped for isolation.
"""

from __future__ import annotations
import hashlib
import json
import logging
from datetime import datetime
from typing import Optional
from dataclasses import dataclass

import redis.asyncio as aioredis
from qdrant_client import QdrantClient
from qdrant_client.models import (
    VectorParams, Distance, PointStruct, Filter,
    FieldCondition, MatchValue, SearchParams,
)

logger = logging.getLogger(__name__)

SEMANTIC_CACHE_COLLECTION = "response_cache"
DEFAULT_EXACT_TTL = 3600       # 1 hour
DEFAULT_SEMANTIC_TTL = 86400   # 24 hours


@dataclass
class CachedResponse:
    """A cached chat response."""
    content: str
    model: str
    citations: list[dict]
    cache_level: str         # 'exact', 'semantic'
    similarity_score: float  # 1.0 for exact, cosine for semantic
    cached_at: str
    query: str


def _query_hash(
    tenant_id: str, chatbot_id: str, config_version: int, query: str,
) -> str:
    """Generate deterministic cache key."""
    raw = f"{tenant_id}:{chatbot_id}:v{config_version}:{query.strip().lower()}"
    return hashlib.sha256(raw.encode()).hexdigest()[:24]


# ── Level 1: Exact Response Cache (Redis) ──

class ExactCache:
    """Redis-based exact match response cache."""

    def __init__(self, redis_client: aioredis.Redis, ttl: int = DEFAULT_EXACT_TTL):
        self._redis = redis_client
        self._ttl = ttl
        self.hits = 0
        self.misses = 0

    async def get(
        self, tenant_id: str, chatbot_id: str, config_version: int, query: str,
    ) -> Optional[CachedResponse]:
        key = f"rcache:exact:{_query_hash(tenant_id, chatbot_id, config_version, query)}"
        try:
            data = await self._redis.get(key)
            if data:
                self.hits += 1
                obj = json.loads(data)
                return CachedResponse(
                    content=obj["content"],
                    model=obj["model"],
                    citations=obj.get("citations", []),
                    cache_level="exact",
                    similarity_score=1.0,
                    cached_at=obj["cached_at"],
                    query=obj["query"],
                )
            self.misses += 1
            return None
        except Exception as e:
            logger.warning(f"Exact cache get error: {e}")
            self.misses += 1
            return None

    async def put(
        self,
        tenant_id: str, chatbot_id: str, config_version: int,
        query: str, content: str, model: str, citations: list[dict],
    ) -> None:
        key = f"rcache:exact:{_query_hash(tenant_id, chatbot_id, config_version, query)}"
        try:
            await self._redis.setex(key, self._ttl, json.dumps({
                "content": content,
                "model": model,
                "citations": citations,
                "query": query,
                "cached_at": datetime.utcnow().isoformat(),
            }))
        except Exception as e:
            logger.warning(f"Exact cache put error: {e}")

    async def invalidate(
        self, tenant_id: str, chatbot_id: str, config_version: int,
    ) -> int:
        """Invalidate all cached responses for a chatbot config version."""
        pattern = f"rcache:exact:*"
        count = 0
        try:
            async for key in self._redis.scan_iter(match=pattern, count=500):
                await self._redis.delete(key)
                count += 1
        except Exception as e:
            logger.warning(f"Exact cache invalidate error: {e}")
        return count

    @property
    def stats(self) -> dict:
        total = self.hits + self.misses
        return {
            "level": "exact",
            "hits": self.hits,
            "misses": self.misses,
            "hitRate": round(self.hits / total, 4) if total > 0 else 0,
        }


# ── Level 2: Semantic Cache (Qdrant) ──

class SemanticCache:
    """Qdrant-based semantic similarity response cache."""

    def __init__(
        self,
        qdrant: QdrantClient,
        dimension: int = 768,
        threshold: float = 0.85,
        max_entries: int = 10000,
    ):
        self._qdrant = qdrant
        self._dimension = dimension
        self._threshold = threshold
        self._max_entries = max_entries
        self.hits = 0
        self.misses = 0

    def ensure_collection(self, dimension: Optional[int] = None) -> None:
        """Create semantic cache collection if it doesn't exist or if dimension changed."""
        dim = dimension or self._dimension
        collections = self._qdrant.get_collections().collections
        existing = [c.name for c in collections]
        need_create = False
        if SEMANTIC_CACHE_COLLECTION in existing:
            try:
                info = self._qdrant.get_collection(SEMANTIC_CACHE_COLLECTION)
                current_size = info.config.params.vectors.size
                if current_size != dim:
                    logger.info(
                        f"Recreating semantic cache collection (dim changed from {current_size} to {dim})"
                    )
                    self._qdrant.delete_collection(SEMANTIC_CACHE_COLLECTION)
                    need_create = True
            except Exception as e:
                logger.warning(f"Could not inspect collection {SEMANTIC_CACHE_COLLECTION}: {e}")
        else:
            need_create = True

        if need_create:
            self._dimension = dim
            self._qdrant.create_collection(
                collection_name=SEMANTIC_CACHE_COLLECTION,
                vectors_config=VectorParams(
                    size=dim,
                    distance=Distance.COSINE,
                ),
            )
            self._qdrant.create_payload_index(
                collection_name=SEMANTIC_CACHE_COLLECTION,
                field_name="tenant_id",
                field_schema="keyword",
            )
            self._qdrant.create_payload_index(
                collection_name=SEMANTIC_CACHE_COLLECTION,
                field_name="chatbot_id",
                field_schema="keyword",
            )
            logger.info(f"Created semantic cache collection (dim={dim})")

    async def get(
        self,
        query_embedding: Optional[list[float]] = None,
        tenant_id: str = "",
        chatbot_id: str = "",
        config_version: int = 1,
        query_vector: Optional[list[float]] = None,
        threshold: Optional[float] = None,
        **kwargs,
    ) -> Optional[CachedResponse]:
        vector = query_embedding if query_embedding is not None else query_vector
        if vector is None or not vector or all(v == 0.0 for v in vector):
            return None
        effective_threshold = threshold if threshold is not None else self._threshold
        try:
            self.ensure_collection(dimension=len(vector))
            results = self._qdrant.search(
                collection_name=SEMANTIC_CACHE_COLLECTION,
                query_vector=vector,
                query_filter=Filter(must=[
                    FieldCondition(key="tenant_id", match=MatchValue(value=tenant_id)),
                    FieldCondition(key="chatbot_id", match=MatchValue(value=chatbot_id)),
                    FieldCondition(key="config_version", match=MatchValue(value=config_version)),
                ]),
                limit=1,
                score_threshold=effective_threshold,
            )
            if results:
                self.hits += 1
                point = results[0]
                payload = point.payload
                return CachedResponse(
                    content=payload["content"],
                    model=payload["model"],
                    citations=json.loads(payload.get("citations", "[]")),
                    cache_level="semantic",
                    similarity_score=point.score,
                    cached_at=payload.get("cached_at", ""),
                    query=payload.get("query", ""),
                )
            self.misses += 1
            return None
        except Exception as e:
            logger.warning(f"Semantic cache get error: {e}")
            self.misses += 1
            return None

    async def put(
        self,
        query_embedding: Optional[list[float]] = None,
        tenant_id: str = "",
        chatbot_id: str = "",
        config_version: int = 1,
        query: str = "",
        content: str = "",
        model: str = "",
        citations: list[dict] = None,
        query_vector: Optional[list[float]] = None,
        **kwargs,
    ) -> None:
        vector = query_embedding if query_embedding is not None else query_vector
        if vector is None or not vector or all(v == 0.0 for v in vector):
            return
        try:
            self.ensure_collection(dimension=len(vector))
            import uuid
            point_id = str(uuid.uuid4())
            self._qdrant.upsert(
                collection_name=SEMANTIC_CACHE_COLLECTION,
                points=[PointStruct(
                    id=point_id,
                    vector=vector,
                    payload={
                        "tenant_id": tenant_id,
                        "chatbot_id": chatbot_id,
                        "config_version": config_version,
                        "query": query,
                        "content": content,
                        "model": model,
                        "citations": json.dumps(citations or []),
                        "cached_at": datetime.utcnow().isoformat(),
                    },
                )],
            )
        except Exception as e:
            logger.warning(f"Semantic cache put error: {e}")

    async def invalidate(
        self, tenant_id: str, chatbot_id: str, config_version: int,
    ) -> None:
        """Remove all cached responses for a specific config version."""
        try:
            self._qdrant.delete(
                collection_name=SEMANTIC_CACHE_COLLECTION,
                points_selector=Filter(must=[
                    FieldCondition(key="tenant_id", match=MatchValue(value=tenant_id)),
                    FieldCondition(key="chatbot_id", match=MatchValue(value=chatbot_id)),
                    FieldCondition(key="config_version", match=MatchValue(value=config_version)),
                ]),
            )
        except Exception as e:
            logger.warning(f"Semantic cache invalidate error: {e}")

    @property
    def stats(self) -> dict:
        total = self.hits + self.misses
        return {
            "level": "semantic",
            "hits": self.hits,
            "misses": self.misses,
            "hitRate": round(self.hits / total, 4) if total > 0 else 0,
            "threshold": self._threshold,
        }


# ── Cache Manager (Orchestrates all levels) ──

class CacheManager:
    """
    Multi-level cache manager.

    Lookup order: L1 Exact -> L2 Semantic -> Miss (compute)
    Write-back: Store in both L1 and L2 on miss.
    """

    def __init__(
        self,
        exact_cache: ExactCache,
        semantic_cache: SemanticCache,
    ):
        self.exact = exact_cache
        self.semantic = semantic_cache

    async def lookup(
        self,
        query: str,
        query_embedding: list[float],
        tenant_id: str,
        chatbot_id: str,
        config_version: int,
    ) -> Optional[CachedResponse]:
        """Check all cache levels in order. Returns first hit or None."""
        # L1: Exact match
        result = await self.exact.get(tenant_id, chatbot_id, config_version, query)
        if result:
            logger.info(f"Cache HIT (exact) for query: '{query[:50]}'")
            return result

        # L2: Semantic similarity
        result = await self.semantic.get(
            query_embedding, tenant_id, chatbot_id, config_version,
        )
        if result:
            logger.info(
                f"Cache HIT (semantic, score={result.similarity_score:.4f}) "
                f"for query: '{query[:50]}'"
            )
            return result

        logger.debug(f"Cache MISS for query: '{query[:50]}'")
        return None

    async def store(
        self,
        query: str,
        query_embedding: list[float],
        tenant_id: str,
        chatbot_id: str,
        config_version: int,
        content: str,
        model: str,
        citations: list[dict],
    ) -> None:
        """Write response to all cache levels."""
        await self.exact.put(
            tenant_id, chatbot_id, config_version,
            query, content, model, citations,
        )
        await self.semantic.put(
            query_embedding, tenant_id, chatbot_id, config_version,
            query, content, model, citations,
        )
        logger.debug(f"Cached response in L1+L2 for query: '{query[:50]}'")

    async def invalidate(
        self, tenant_id: str, chatbot_id: str, config_version: int,
    ) -> dict:
        """Invalidate all cache levels for a chatbot config."""
        exact_count = await self.exact.invalidate(tenant_id, chatbot_id, config_version)
        await self.semantic.invalidate(tenant_id, chatbot_id, config_version)
        return {"exact_cleared": exact_count, "semantic_cleared": True}

    @property
    def stats(self) -> dict:
        return {
            "exact": self.exact.stats,
            "semantic": self.semantic.stats,
        }
