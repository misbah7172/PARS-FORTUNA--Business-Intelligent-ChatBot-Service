"""Chat API — send messages and receive LLM responses with optional SSE streaming."""

from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
import json

from app.database import get_db
from app.services.llm.providers import get_llm_provider
from app.services.llm.orchestrator import ChatOrchestrator
from app.services.embedding_provider import get_embedding_provider
from app.services.embedding_service import EmbeddingService
from app.services.embedding_cache import EmbeddingCache
from app.services.retrieval.vector_retriever import VectorRetriever
from app.services.retrieval.keyword_retriever import KeywordRetriever
from app.services.retrieval.hybrid_retriever import HybridRetriever

router = APIRouter(prefix="/chat", tags=["chat"])


def _build_orchestrator() -> ChatOrchestrator:
    """Build chat orchestrator with all dependencies."""
    from app.config import settings
    from qdrant_client import QdrantClient
    import redis.asyncio as aioredis

    # LLM provider
    llm = get_llm_provider(
        provider=getattr(settings, "llm_provider", "mock"),
        api_key=getattr(settings, "openai_api_key", "") or
                getattr(settings, "google_api_key", "") or
                getattr(settings, "anthropic_api_key", "") or "",
        ollama_url=getattr(settings, "ollama_url", "http://localhost:11434"),
    )

    # Embedding service
    emb_provider = get_embedding_provider(
        provider=getattr(settings, "embedding_provider", "stub"),
        model=getattr(settings, "embedding_model", "BAAI/bge-m3"),
        api_key=getattr(settings, "openai_api_key", ""),
    )
    qdrant = QdrantClient(host=settings.qdrant_host, port=settings.qdrant_port)
    redis_client = aioredis.from_url(settings.redis_url, decode_responses=True)
    cache = EmbeddingCache(redis_client)
    embedding_service = EmbeddingService(provider=emb_provider, qdrant=qdrant, cache=cache)

    # Retrieval
    vector_retriever = VectorRetriever(qdrant=qdrant)
    keyword_retriever = KeywordRetriever()
    hybrid_retriever = HybridRetriever(vector_retriever, keyword_retriever)

    return ChatOrchestrator(
        llm=llm,
        embedding_service=embedding_service,
        hybrid_retriever=hybrid_retriever,
    )


from pydantic import BaseModel, Field, AliasChoices

# ── Schemas ──

class ChatRequest(BaseModel):
    model_config = {"populate_by_name": True, "extra": "ignore"}

    conversationId: str = Field(
        ...,
        validation_alias=AliasChoices("conversationId", "conversation_id"),
        description="Active conversation UUID",
    )
    chatbotId: str | None = Field(
        None,
        validation_alias=AliasChoices("chatbotId", "chatbot_id"),
        description="Optional Chatbot UUID override",
    )
    message: str = Field(..., min_length=1, max_length=10000)
    stream: bool = Field(False, description="Enable SSE streaming")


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
    citations: list[CitationOut] = []
    chunksUsed: int = 0


# ── Endpoints ──

@router.post("")
async def chat(
    request: ChatRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Send a message to a chatbot and receive a response.

    If `stream=true`, returns an SSE stream of token events:
      - event: token   data: {"delta": "word"}
      - event: done    data: {full response metadata}

    If `stream=false`, returns a complete ChatResponse JSON.
    """
    try:
        orchestrator = _build_orchestrator()

        if request.stream:
            # SSE streaming response
            async def event_generator():
                async for event in await orchestrator.chat(
                    db=db,
                    conversation_id=request.conversationId,
                    user_message=request.message,
                    stream=True,
                ):
                    yield f"event: {event['event']}\ndata: {json.dumps(event['data'])}\n\n"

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
            result = await orchestrator.chat(
                db=db,
                conversation_id=request.conversationId,
                user_message=request.message,
                stream=False,
            )
            return result

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")
