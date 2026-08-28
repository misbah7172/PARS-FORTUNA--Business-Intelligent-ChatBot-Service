"""Cache management API — stats, invalidation, and configuration."""

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.services.response_cache import CacheManager, ExactCache, SemanticCache
from app.services.embedding_provider import get_embedding_provider

router = APIRouter(prefix="/cache", tags=["cache"])


def _get_cache_manager() -> CacheManager:
    """Build cache manager from config."""
    from app.config import settings
    from qdrant_client import QdrantClient
    import redis.asyncio as aioredis

    redis_client = aioredis.from_url(settings.redis_url, decode_responses=True)
    qdrant = QdrantClient(host=settings.qdrant_host, port=settings.qdrant_port)

    provider = get_embedding_provider(
        provider=getattr(settings, "embedding_provider", "stub"),
        model=getattr(settings, "embedding_model", "BAAI/bge-m3"),
        api_key=getattr(settings, "openai_api_key", ""),
    )

    exact = ExactCache(
        redis_client,
        ttl=getattr(settings, "cache_exact_ttl", 3600),
    )
    semantic = SemanticCache(
        qdrant,
        dimension=provider.dimension,
        threshold=getattr(settings, "cache_semantic_threshold", 0.92),
    )

    return CacheManager(exact_cache=exact, semantic_cache=semantic)


@router.get("/stats")
async def get_cache_stats():
    """Get hit/miss statistics for all cache levels."""
    manager = _get_cache_manager()
    return manager.stats


@router.post("/invalidate")
async def invalidate_cache(
    chatbot_id: str = Query(...),
    config_version: int = Query(1),
    tenant_id: str = Query("00000000-0000-4000-a000-000000000001"),
):
    """Invalidate all cached responses for a chatbot config version."""
    manager = _get_cache_manager()
    result = await manager.invalidate(tenant_id, chatbot_id, config_version)
    return {"status": "invalidated", **result}


@router.post("/warmup")
async def warmup_semantic_cache():
    """Ensure semantic cache Qdrant collection exists."""
    manager = _get_cache_manager()
    manager.semantic.ensure_collection()
    return {"status": "ready", "collection": "response_cache"}
