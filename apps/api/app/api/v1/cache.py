"""Cache management API — stats, invalidation, and telemetry analytics."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.domain.models import LLMRequestLog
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
async def get_cache_stats(
    tenant_id: Optional[str] = Query(None),
    timeframe: str = Query("7d"),
    db: AsyncSession = Depends(get_db),
):
    """Get hit/miss statistics and real-time cost telemetry aggregated from llm_requests log."""
    now = datetime.utcnow()
    if timeframe == "24h":
        start_time = now - timedelta(hours=24)
    elif timeframe == "30d":
        start_time = now - timedelta(days=30)
    else:
        start_time = now - timedelta(days=7)

    conditions = [LLMRequestLog.created_at >= start_time]
    if tenant_id:
        try:
            conditions.append(LLMRequestLog.tenant_id == uuid.UUID(str(tenant_id)))
        except Exception:
            pass

    # Exact Hits count
    exact_hits_res = await db.execute(
        select(func.count(LLMRequestLog.id)).where(
            and_(*conditions, LLMRequestLog.cache_hit == True, LLMRequestLog.cache_type == "exact")
        )
    )
    exact_hits = exact_hits_res.scalar() or 0

    # Semantic Hits count
    semantic_hits_res = await db.execute(
        select(func.count(LLMRequestLog.id)).where(
            and_(*conditions, LLMRequestLog.cache_hit == True, LLMRequestLog.cache_type == "semantic")
        )
    )
    semantic_hits = semantic_hits_res.scalar() or 0

    # Misses count
    misses_res = await db.execute(
        select(func.count(LLMRequestLog.id)).where(
            and_(*conditions, LLMRequestLog.cache_hit == False)
        )
    )
    misses = misses_res.scalar() or 0

    # Aggregated Tokens, Costs, Latency
    totals_res = await db.execute(
        select(
            func.count(LLMRequestLog.id).label("total_reqs"),
            func.coalesce(func.sum(LLMRequestLog.total_tokens), 0).label("total_tokens"),
            func.coalesce(func.sum(LLMRequestLog.input_tokens), 0).label("input_tokens"),
            func.coalesce(func.sum(LLMRequestLog.output_tokens), 0).label("output_tokens"),
            func.coalesce(func.sum(LLMRequestLog.estimated_cost), 0.0).label("total_cost"),
            func.coalesce(func.avg(LLMRequestLog.latency_ms), 0.0).label("avg_latency"),
        ).where(and_(*conditions))
    )
    row = totals_res.one_or_none()

    total_reqs = row.total_reqs if row else (exact_hits + semantic_hits + misses)
    total_tokens = row.total_tokens if row else 0
    input_tokens = row.input_tokens if row else 0
    output_tokens = row.output_tokens if row else 0
    total_cost = float(row.total_cost) if row else 0.0
    avg_latency = float(row.avg_latency) if row else 0.0

    total_hits = exact_hits + semantic_hits
    hit_rate = round(total_hits / total_reqs, 4) if total_reqs > 0 else 0.0

    return {
        "exact": {
            "hits": exact_hits,
            "misses": misses,
            "hitRate": round(exact_hits / (exact_hits + misses), 4) if (exact_hits + misses) > 0 else 0,
        },
        "semantic": {
            "hits": semantic_hits,
            "misses": misses,
            "hitRate": round(semantic_hits / (semantic_hits + misses), 4) if (semantic_hits + misses) > 0 else 0,
            "threshold": 0.92,
        },
        "totalRequests": total_reqs,
        "totalHits": total_hits,
        "cacheHitRate": hit_rate,
        "cacheMisses": misses,
        "totalTokens": total_tokens,
        "inputTokens": input_tokens,
        "outputTokens": output_tokens,
        "estimatedCost": round(total_cost, 6),
        "avgLatencyMs": round(avg_latency, 2),
    }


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

