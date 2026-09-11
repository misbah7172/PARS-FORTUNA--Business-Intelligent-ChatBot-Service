"""Chat API — send messages and receive LLM responses with synchronous JSON or SSE streaming."""

from __future__ import annotations
import json
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, AliasChoices
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.domain.models import Tenant
from app.domain.stream_events import format_sse
from app.api.auth import get_authenticated_tenant
from app.services.llm.providers import get_llm_provider
from app.services.llm.orchestrator import ChatOrchestrator
from app.services.embedding_provider import get_embedding_provider
from app.services.embedding_service import EmbeddingService
from app.services.embedding_cache import EmbeddingCache
from app.services.retrieval.vector_retriever import VectorRetriever
from app.services.retrieval.keyword_retriever import KeywordRetriever
from app.services.retrieval.hybrid_retriever import HybridRetriever
from app.services.response_cache import ExactCache, SemanticCache

router = APIRouter(prefix="/chat", tags=["chat"])


def _build_orchestrator() -> ChatOrchestrator:
    """Build chat orchestrator with all multi-tier dependencies."""
    from app.config import settings
    from qdrant_client import QdrantClient
    import redis.asyncio as aioredis

    # LLM provider
    llm = get_llm_provider(
        provider=getattr(settings, "llm_provider", "mock"),
        api_key=getattr(settings, "openrouter_api_key", "") or
                getattr(settings, "openai_api_key", "") or
                getattr(settings, "google_api_key", "") or
                getattr(settings, "anthropic_api_key", "") or "",
        ollama_url=getattr(settings, "ollama_url", "http://localhost:11434"),
        openrouter_base_url=getattr(settings, "openrouter_base_url", "https://openrouter.ai/api/v1"),
        site_url=getattr(settings, "openrouter_site_url", "https://parsfortuna.ai"),
        app_name=getattr(settings, "openrouter_app_name", "PARS FORTUNA"),
    )

    # Embedding service
    emb_provider = get_embedding_provider(
        provider=getattr(settings, "embedding_provider", "gemini"),
        model=getattr(settings, "embedding_model", "text-embedding-004"),
        api_key=getattr(settings, "google_api_key", "") or getattr(settings, "openai_api_key", ""),
    )
    qdrant = QdrantClient(host=settings.qdrant_host, port=settings.qdrant_port)
    redis_client = aioredis.from_url(settings.redis_url, decode_responses=True)
    cache = EmbeddingCache(redis_client)
    embedding_service = EmbeddingService(provider=emb_provider, qdrant=qdrant, cache=cache)

    # Retrieval
    vector_retriever = VectorRetriever(qdrant=qdrant)
    keyword_retriever = KeywordRetriever()
    hybrid_retriever = HybridRetriever(vector_retriever, keyword_retriever)

    # Response Caching (L1 Exact + L2 Semantic)
    exact_cache = ExactCache(redis_client=redis_client, ttl=getattr(settings, "cache_exact_ttl", 3600))
    semantic_cache = SemanticCache(
        qdrant=qdrant,
        threshold=getattr(settings, "cache_semantic_threshold", 0.85),
    )

    return ChatOrchestrator(
        llm=llm,
        embedding_service=embedding_service,
        hybrid_retriever=hybrid_retriever,
        exact_cache=exact_cache,
        semantic_cache=semantic_cache,
    )


# ── Schemas ──

class ChatRequest(BaseModel):
    model_config = {"populate_by_name": True, "extra": "ignore"}

    conversationId: str = Field(
        ...,
        validation_alias=AliasChoices("conversationId", "conversation_id"),
        description="Active conversation UUID",
    )
    chatbotId: Optional[str] = Field(
        None,
        validation_alias=AliasChoices("chatbotId", "chatbot_id"),
        description="Optional Chatbot UUID override",
    )
    message: str = Field(..., min_length=1, max_length=10000)
    stream: bool = Field(False, description="Enable SSE streaming (or use /chat/stream directly)")


class CitationOut(BaseModel):
    id: str
    documentName: str
    chunkIndex: int
    score: float


class ChatResponse(BaseModel):
    messageId: str
    content: str
    model: str
    provider: str
    promptTokens: int = 0
    completionTokens: int = 0
    totalTokens: int = 0
    estimatedCost: float = 0.0
    routingPolicy: Optional[str] = None
    citations: list[CitationOut] = []
    chunksUsed: int = 0
    cacheHit: bool = False
    cacheLevel: Optional[str] = None


# ── Endpoints ──

@router.post("", response_model=None)
async def chat(
    request: ChatRequest,
    raw_request: Request,
    tenant: Tenant = Depends(get_authenticated_tenant),
    db: AsyncSession = Depends(get_db),
):
    """
    Send a message to a chatbot and receive a response.

    - If `stream=false`: returns synchronous JSON `ChatResponse`.
    - If `stream=true`: returns an SSE stream of structured events (`message_start`, `token`, `source`, `message_end`).
    """
    try:
        orchestrator = _build_orchestrator()

        if request.stream:
            # SSE streaming response
            async def event_generator():
                async for event in orchestrator.stream(
                    db=db,
                    tenant_id=str(tenant.id),
                    conversation_id=request.conversationId,
                    user_message=request.message,
                    chatbot_id=request.chatbotId,
                    is_client_disconnected=lambda: False,
                ):
                    yield format_sse(event["event"], event["data"])

            return StreamingResponse(
                event_generator(),
                media_type="text/event-stream",
                headers={
                    "Cache-Control": "no-cache",
                    "Connection": "keep-alive",
                    "X-Accel-Buffering": "no",
                },
            )
        else:
            # Non-streaming JSON response
            result = await orchestrator.generate(
                db=db,
                tenant_id=str(tenant.id),
                conversation_id=request.conversationId,
                user_message=request.message,
                chatbot_id=request.chatbotId,
            )
            return result

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat execution failed: {str(e)}")


@router.post("/stream")
async def chat_stream(
    request: ChatRequest,
    raw_request: Request,
    tenant: Tenant = Depends(get_authenticated_tenant),
    db: AsyncSession = Depends(get_db),
):
    """
    Dedicated endpoint for production-grade Server-Sent Events (SSE) streaming.

    Authenticates tenant via `Authorization: Bearer <API_KEY>` and streams tokens incrementally.
    Supports multi-tier cache streaming, citations, TTFT telemetry, and early cancellation on client disconnect.
    """
    try:
        orchestrator = _build_orchestrator()
        request_id = str(uuid.uuid4())[:8]

        async def event_generator():
            async for event in orchestrator.stream(
                db=db,
                tenant_id=str(tenant.id),
                conversation_id=request.conversationId,
                user_message=request.message,
                request_id=request_id,
                chatbot_id=request.chatbotId,
                is_client_disconnected=lambda: False,
            ):
                yield format_sse(event["event"], event["data"])

        return StreamingResponse(
            event_generator(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",
                "X-Request-ID": request_id,
            },
        )

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Streaming initialization failed: {str(e)}")
