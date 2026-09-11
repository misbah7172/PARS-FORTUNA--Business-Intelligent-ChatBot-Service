"""Embedding API endpoints — embed text, embed document chunks, manage vectors."""

from uuid import UUID
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.services.embedding_provider import get_embedding_provider, reset_provider
from app.services.embedding_service import EmbeddingService
from app.services.embedding_cache import EmbeddingCache

router = APIRouter(prefix="/embeddings", tags=["embeddings"])


def _get_embedding_service(use_cache: bool = True) -> EmbeddingService:
    """Build the embedding service with provider, Qdrant, and optional cache."""
    from app.config import settings
    from qdrant_client import QdrantClient
    import redis.asyncio as aioredis

    provider = get_embedding_provider(
        provider=getattr(settings, "embedding_provider", "gemini"),
        model=getattr(settings, "embedding_model", "text-embedding-004"),
        api_key=getattr(settings, "google_api_key", "") or getattr(settings, "openai_api_key", ""),
    )

    qdrant = QdrantClient(
        host=settings.qdrant_host,
        port=settings.qdrant_port,
    )

    cache = None
    if use_cache:
        redis_client = aioredis.from_url(
            settings.redis_url,
            decode_responses=True,
        )
        cache = EmbeddingCache(redis_client)

    return EmbeddingService(provider=provider, qdrant=qdrant, cache=cache)


# ── Schemas ──


class EmbedRequest(BaseModel):
    texts: list[str] = Field(..., min_length=1, max_length=100)


class EmbedResponse(BaseModel):
    embeddings: list[list[float]]
    model: str
    dimension: int
    count: int
    cached: Optional[int] = None


class EmbedDocumentResponse(BaseModel):
    documentId: str
    documentName: str
    chunksEmbedded: int
    model: str
    dimension: int


# ── Endpoints ──


@router.post("/embed", response_model=EmbedResponse)
async def embed_texts(request: EmbedRequest):
    """
    Embed a batch of texts (max 100).
    Returns embedding vectors with model info.
    Uses Redis cache for repeated texts.
    """
    service = _get_embedding_service()
    embeddings = await service.embed_texts(request.texts)

    return EmbedResponse(
        embeddings=embeddings,
        model=service.provider.model_name,
        dimension=service.provider.dimension,
        count=len(embeddings),
        cached=service.cache_stats.get("hits") if service.cache else None,
    )


@router.post("/documents/{document_id}/embed", response_model=EmbedDocumentResponse)
async def embed_document(
    document_id: UUID,
    batch_size: int = Query(64, ge=1, le=256),
    db: AsyncSession = Depends(get_db),
):
    """
    Embed all chunks of a document and store vectors in Qdrant.
    This is called after document processing (Phase D) to make chunks searchable.
    """
    try:
        service = _get_embedding_service()
        result = await service.embed_and_store_chunks(
            db=db,
            document_id=str(document_id),
            batch_size=batch_size,
        )
        return EmbedDocumentResponse(**result)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Embedding failed: {str(e)}")


@router.delete("/documents/{document_id}/vectors", status_code=204)
async def delete_document_vectors(document_id: UUID):
    """Delete all vectors for a document from Qdrant."""
    service = _get_embedding_service(use_cache=False)
    await service.delete_document_vectors(str(document_id))


@router.get("/model")
async def get_model_info():
    """Get current embedding model information."""
    service = _get_embedding_service(use_cache=False)
    return {
        "provider": type(service.provider).__name__,
        "model": service.provider.model_name,
        "dimension": service.provider.dimension,
    }


@router.get("/collection")
async def get_collection_info():
    """Get Qdrant collection status and statistics."""
    service = _get_embedding_service(use_cache=False)
    return await service.get_collection_info()


@router.get("/cache/stats")
async def get_cache_stats():
    """Get embedding cache hit/miss statistics."""
    service = _get_embedding_service()
    return service.cache_stats
