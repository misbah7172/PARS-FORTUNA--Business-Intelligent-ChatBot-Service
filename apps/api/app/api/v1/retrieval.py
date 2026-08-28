"""Retrieval API — search knowledge bases using vector, keyword, or hybrid strategies."""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.api.v1.constants import DEFAULT_TENANT_UUID
from app.services.embedding_provider import get_embedding_provider
from app.services.embedding_service import EmbeddingService
from app.services.embedding_cache import EmbeddingCache
from app.services.retrieval.vector_retriever import VectorRetriever
from app.services.retrieval.keyword_retriever import KeywordRetriever
from app.services.retrieval.hybrid_retriever import HybridRetriever
from app.services.retrieval.context_builder import build_context

router = APIRouter(prefix="/retrieval", tags=["retrieval"])


# ── Helpers ──

def _build_services():
    """Build retrieval services from config."""
    from app.config import settings
    from qdrant_client import QdrantClient
    import redis.asyncio as aioredis

    provider = get_embedding_provider(
        provider=getattr(settings, "embedding_provider", "stub"),
        model=getattr(settings, "embedding_model", "BAAI/bge-m3"),
        api_key=getattr(settings, "openai_api_key", ""),
    )

    qdrant = QdrantClient(host=settings.qdrant_host, port=settings.qdrant_port)
    redis_client = aioredis.from_url(settings.redis_url, decode_responses=True)
    cache = EmbeddingCache(redis_client)

    embedding_service = EmbeddingService(provider=provider, qdrant=qdrant, cache=cache)
    vector_retriever = VectorRetriever(qdrant=qdrant)
    keyword_retriever = KeywordRetriever()
    hybrid_retriever = HybridRetriever(
        vector_retriever=vector_retriever,
        keyword_retriever=keyword_retriever,
    )

    return embedding_service, hybrid_retriever


# ── Schemas ──

class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    knowledge_base_ids: list[str] = Field(..., min_length=1)
    strategy: str = Field("hybrid", pattern="^(vector|keyword|hybrid)$")
    top_k: int = Field(10, ge=1, le=50)
    max_tokens: int = Field(4096, ge=256, le=16384)
    include_metadata: bool = True


class CitationResponse(BaseModel):
    id: str
    documentName: str
    chunkIndex: int
    score: float


class ChunkResponse(BaseModel):
    chunkId: str
    documentId: str
    knowledgeBaseId: str
    content: str
    score: float
    chunkIndex: int
    tokenCount: int
    documentName: str
    source: str


class SearchResponse(BaseModel):
    query: str
    strategy: str
    context: str
    chunks: list[ChunkResponse]
    citations: list[CitationResponse]
    totalTokens: int
    chunksUsed: int
    chunksDropped: int


# ── Endpoints ──

@router.post("/search", response_model=SearchResponse)
async def search(
    request: SearchRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Search knowledge bases using vector, keyword, or hybrid retrieval.

    1. Embeds the query
    2. Retrieves chunks using the chosen strategy
    3. Builds context with deduplication, token budgeting, and citations
    """
    embedding_service, hybrid_retriever = _build_services()

    # Embed query
    query_embedding = await embedding_service.embed_query(request.query)

    # Retrieve
    chunks = await hybrid_retriever.search(
        query=request.query,
        query_embedding=query_embedding,
        knowledge_base_ids=request.knowledge_base_ids,
        tenant_id=str(DEFAULT_TENANT_UUID),
        db=db,
        strategy=request.strategy,
        top_k=request.top_k,
    )

    # Build context
    ctx = build_context(
        chunks=chunks,
        max_tokens=request.max_tokens,
        max_chunks=request.top_k,
        include_metadata=request.include_metadata,
    )

    return SearchResponse(
        query=request.query,
        strategy=request.strategy,
        context=ctx.text,
        chunks=[
            ChunkResponse(
                chunkId=c.chunk_id,
                documentId=c.document_id,
                knowledgeBaseId=c.knowledge_base_id,
                content=c.content[:500],
                score=round(c.score, 4),
                chunkIndex=c.chunk_index,
                tokenCount=c.token_count,
                documentName=c.document_name,
                source=c.source,
            )
            for c in ctx.chunks
        ],
        citations=[
            CitationResponse(
                id=cit.id,
                documentName=cit.document_name,
                chunkIndex=cit.chunk_index,
                score=cit.score,
            )
            for cit in ctx.citations
        ],
        totalTokens=ctx.total_tokens,
        chunksUsed=ctx.chunks_used,
        chunksDropped=ctx.chunks_dropped,
    )
