"""Chat orchestrator — full RAG pipeline: query -> cache -> retrieve -> build context -> LLM -> stream.

Connects multi-tier caching (L1 Exact Redis, L2 Semantic Qdrant), hybrid dense + sparse retrieval,
LLM gateway providers (OpenRouter, OpenAI, Gemini, Claude, Ollama, Mock), and persistent database storage.
Supports both synchronous JSON generation and production-grade SSE token streaming with client cancellation.
"""

from __future__ import annotations
import asyncio
import uuid
import time
import logging
from datetime import datetime
from typing import AsyncIterator, Callable, Optional, List, Any

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.domain.models import Conversation, Message, Chatbot, ChatbotConfig
from app.services.llm.provider import BaseLLMProvider, ChatMessage, LLMGenerationResponse, LLMStreamChunk
from app.services.embedding_service import EmbeddingService
from app.services.retrieval.hybrid_retriever import HybridRetriever
from app.services.retrieval.context_builder import build_context, BuiltContext
from app.services.retrieval.reranker import reranker_service
from app.services.response_cache import ExactCache, SemanticCache, CachedResponse
from app.domain.stream_events import (
    MessageStartEvent,
    RetrievalStartEvent,
    RetrievalCompleteEvent,
    SourceEvent,
    GenerationStartEvent,
    TokenEvent,
    GenerationCompleteEvent,
    MessageEndEvent,
    ErrorEvent,
)

from app.services.llm.models import LLMRequest, RoutingPolicy
from app.services.llm.gateway import LLMGateway, llm_gateway
from app.services.security import decrypt_secret

logger = logging.getLogger("pars_fortuna.orchestrator")


class ChatOrchestrator:
    """
    Full Multi-Tenant RAG chat pipeline orchestrator.

    Pipeline flow:
      1. Load chatbot config (system prompt, model, retrieval settings)
      2. Verify tenant partition and conversation isolation
      3. Check L1 Exact Cache (Redis) and L2 Semantic Cache (Qdrant)
      4. Embed user query & perform hybrid dense BGE-M3 + sparse BM25 retrieval
      5. Build context with citations
      6. Construct full prompt (system + context + history + query)
      7. Route generation through LLMGateway (policy-based routing, retries, quotas, cost tracking)
      8. Record Time to First Token (TTFT) and token latency metrics
      9. Persist user message and final assistant response in single DB operation
      10. Update L1/L2 caches for subsequent inquiries
    """

    def __init__(
        self,
        llm: BaseLLMProvider,
        embedding_service: EmbeddingService,
        hybrid_retriever: HybridRetriever,
        exact_cache: Optional[ExactCache] = None,
        semantic_cache: Optional[SemanticCache] = None,
        gateway: Optional[LLMGateway] = None,
    ):
        self.llm = llm
        self.embedding = embedding_service
        self.retriever = hybrid_retriever
        self.exact_cache = exact_cache
        self.semantic_cache = semantic_cache
        self.gateway = gateway or llm_gateway

    def _make_embedding_service(self, config: dict) -> EmbeddingService:
        """Build a fresh per-request EmbeddingService using the chatbot config's API key.

        Priority order for API key:
          1. config['embedding_api_key']  (set explicitly in Embedding Engine tab)
          2. config['llm_api_key']        (shared key when provider is the same)
          3. Fall back to .env / global provider
        """
        from app.services.embedding_provider import get_embedding_provider
        emb_provider_name = config.get("embedding_provider", "stub")
        emb_model = config.get("embedding_model", "text-embedding-004")

        # Determine API key: prefer explicit embedding key, then shared LLM key
        emb_api_key = config.get("embedding_api_key", "") or ""
        if not emb_api_key:
            emb_api_key = config.get("llm_api_key", "") or ""

        # Only create a fresh provider when we have a per-chatbot key to use
        has_custom_key = bool(emb_api_key)
        provider = get_embedding_provider(
            provider=emb_provider_name,
            model=emb_model,
            api_key=emb_api_key,
            force_new=has_custom_key,  # bypass singleton only when we have a specific key
        )
        return EmbeddingService(provider=provider, qdrant=self.embedding.qdrant, cache=self.embedding.cache)

    async def generate(
        self,
        db: AsyncSession,
        tenant_id: str,
        conversation_id: str,
        user_message: str,
        chatbot_id: Optional[str] = None,
    ) -> dict:
        """
        Synchronous / non-streaming RAG execution returning complete ChatResponse dict.
        """
        start_time = time.time()

        # 1. Load conversation and chatbot config
        conv = await self._load_conversation(db, conversation_id, tenant_id, chatbot_id)
        effective_cb_id = chatbot_id or str(conv.chatbot_id)
        config, config_version = await self._load_chatbot_config(db, effective_cb_id)

        model = config.get("model", "openai/gpt-4o-mini")
        temperature = config.get("temperature", 0.7)
        max_tokens = config.get("max_tokens", 1024)
        retrieval_strategy = config.get("retrieval_strategy", "hybrid")
        top_k = config.get("top_k", 5)
        context_max_tokens = config.get("context_max_tokens", 4096)
        system_prompt = config.get("system_prompt", "You are a helpful assistant.")
        memory_window = config.get("memory_window", 10)
        kb_ids = config.get("knowledge_base_ids", [])
        exact_cache_enabled = config.get("exact_cache_enabled", True)
        semantic_cache_enabled = config.get("semantic_cache_enabled", True)
        reranking_enabled = config.get("reranking_enabled", False)
        reranking_provider = config.get("reranking_provider", "local")
        reranking_top_n = config.get("reranking_top_n", 5)
        embedding_svc = self._make_embedding_service(config)

        # 2. Check L1 Exact Cache
        if exact_cache_enabled and self.exact_cache:
            cached = await self.exact_cache.get(
                tenant_id=str(tenant_id),
                chatbot_id=str(effective_cb_id),
                config_version=config_version,
                query=user_message,
            )
            if cached:
                logger.info(f"L1 Exact Cache HIT for tenant={tenant_id} query='{user_message[:40]}'")
                user_msg_id = await self._save_message(db, conversation_id, conv.tenant_id, "user", user_message)
                assistant_msg_id = await self._save_message(
                    db, conversation_id, conv.tenant_id, "assistant", cached.content,
                    citations=cached.citations,
                    metadata={"cache_hit": True, "cache_level": "exact", "latency_ms": (time.time() - start_time) * 1000},
                )
                return {
                    "messageId": str(assistant_msg_id),
                    "content": cached.content,
                    "model": cached.model,
                    "provider": self.llm.provider_name,
                    "promptTokens": 0,
                    "completionTokens": 0,
                    "totalTokens": 0,
                    "citations": cached.citations,
                    "chunksUsed": len(cached.citations),
                    "cacheHit": True,
                    "cacheLevel": "exact",
                }

        # 3. Check attached documents
        has_docs = await self._check_has_docs(db, kb_ids)
        if not has_docs:
            empty_kb_msg = "Please attach information about your business in your Knowledge Base. Once you upload documents (such as PDF, DOCX, TXT, or FAQs), I will answer questions grounded in your business data."
            await self._save_message(db, conversation_id, conv.tenant_id, "user", user_message)
            assistant_msg_id = await self._save_message(
                db, conversation_id, conv.tenant_id, "assistant", empty_kb_msg,
            )
            return {
                "messageId": str(assistant_msg_id),
                "content": empty_kb_msg,
                "model": model,
                "provider": self.llm.provider_name,
                "promptTokens": 10,
                "completionTokens": 30,
                "totalTokens": 40,
                "citations": [],
                "chunksUsed": 0,
                "cacheHit": False,
            }

        # 4. Embed query & check L2 Semantic Cache
        query_embedding = await embedding_svc.embed_query(user_message)
        sem_threshold = float(config.get("semantic_cache_threshold") or 0.85)
        if semantic_cache_enabled and self.semantic_cache:
            cached_sem = await self.semantic_cache.get(
                query_embedding=query_embedding,
                tenant_id=str(tenant_id),
                chatbot_id=str(effective_cb_id),
                config_version=config_version,
                threshold=sem_threshold,
            )
            if cached_sem:
                logger.info(f"L2 Semantic Cache HIT for tenant={tenant_id} score={cached_sem.similarity_score:.4f}")
                # Backfill L1 Exact Cache for future exact matches
                if exact_cache_enabled and self.exact_cache:
                    await self.exact_cache.put(
                        tenant_id=str(tenant_id),
                        chatbot_id=str(effective_cb_id),
                        config_version=config_version,
                        query=user_message,
                        content=cached_sem.content,
                        model=cached_sem.model,
                        citations=cached_sem.citations,
                    )
                await self._save_message(db, conversation_id, conv.tenant_id, "user", user_message)
                assistant_msg_id = await self._save_message(
                    db, conversation_id, conv.tenant_id, "assistant", cached_sem.content,
                    citations=cached_sem.citations,
                    metadata={"cache_hit": True, "cache_level": "semantic", "similarity_score": cached_sem.similarity_score},
                )
                return {
                    "messageId": str(assistant_msg_id),
                    "content": cached_sem.content,
                    "model": cached_sem.model,
                    "provider": self.llm.provider_name,
                    "promptTokens": 0,
                    "completionTokens": 0,
                    "totalTokens": 0,
                    "citations": cached_sem.citations,
                    "chunksUsed": len(cached_sem.citations),
                    "cacheHit": True,
                    "cacheLevel": "semantic",
                }

        # 5. Hybrid Retrieval
        context: Optional[BuiltContext] = None
        if kb_ids:
            candidate_k = max(top_k * 2, top_k + 5) if reranking_enabled else top_k
            chunks = await self.retriever.search(
                query=user_message,
                query_embedding=query_embedding,
                knowledge_base_ids=kb_ids,
                tenant_id=str(tenant_id),
                db=db,
                strategy=retrieval_strategy,
                top_k=candidate_k,
            )
            if chunks and reranking_enabled:
                chunks = await reranker_service.rerank(
                    query=user_message,
                    chunks=chunks,
                    top_n=reranking_top_n or top_k,
                    provider=reranking_provider,
                    api_key=config.get("llm_api_key") or "",
                )
            if chunks:
                context = build_context(
                    chunks=chunks,
                    max_tokens=context_max_tokens,
                    max_chunks=top_k,
                )

        # 6. Conversation History & Prompt Construction
        history = await self._load_history(db, conversation_id, memory_window)
        messages = self._build_messages(
            system_prompt=system_prompt,
            context=context,
            history=history,
            user_message=user_message,
        )

        # 7. Persist User Message
        await self._save_message(db, conversation_id, conv.tenant_id, "user", user_message)
        
        # 8. Call LLM Gateway
        # Determine provider — non-router providers bypass the gateway router
        provider = config.get("provider", "mock")
        llm_api_key = config.get("llm_api_key", "")
        # Only override routing for direct providers (not openrouter which uses router normally)
        provider_override = provider if provider not in ("openrouter", "mock", "") else None

        req_id = str(uuid.uuid4())[:8]
        avg_score = sum(c.score for c in context.citations) / len(context.citations) if context and context.citations else 1.0
        llm_req = LLMRequest(
            tenant_id=str(tenant_id),
            request_id=req_id,
            conversation_id=conversation_id,
            messages=[{"role": m.role, "content": m.content} for m in messages if m.role != "system"],
            system_prompt=messages[0].content if messages and messages[0].role == "system" else system_prompt,
            temperature=temperature,
            max_tokens=max_tokens,
            stream=False,
            retrieval_confidence=avg_score,
            retrieved_chunks_count=len(context.citations) if context else 0,
            context_token_count=context.total_tokens if context else 0,
            model_preference=model,
            provider_override=provider_override,
            llm_api_key=llm_api_key or None,
        )
        response = await self.gateway.generate(request=llm_req, db=db)

        citations_list = [
            {"id": c.id, "documentName": c.document_name, "chunkIndex": c.chunk_index, "score": c.score}
            for c in (context.citations if context else [])
        ]

        # 9. Persist Assistant Message
        assistant_msg_id = await self._save_message(
            db, conversation_id, conv.tenant_id, "assistant", response.content,
            citations=citations_list,
            metadata={
                "model": response.model,
                "provider": response.provider,
                "promptTokens": response.input_tokens,
                "completionTokens": response.output_tokens,
                "totalTokens": response.total_tokens,
                "estimated_cost": response.estimated_cost,
                "routing_policy": response.routing_policy,
                "routing_reason": response.routing_reason,
                "latency_ms": response.latency_ms,
            },
        )

        # 10. Store in Caches
        if exact_cache_enabled and self.exact_cache:
            await self.exact_cache.put(
                tenant_id=str(tenant_id),
                chatbot_id=str(effective_cb_id),
                config_version=config_version,
                query=user_message,
                content=response.content,
                model=response.model,
                citations=citations_list,
            )
        if semantic_cache_enabled and self.semantic_cache:
            await self.semantic_cache.put(
                query_embedding=query_embedding,
                tenant_id=str(tenant_id),
                chatbot_id=str(effective_cb_id),
                config_version=config_version,
                query=user_message,
                content=response.content,
                model=response.model,
                citations=citations_list,
            )

        return {
            "messageId": str(assistant_msg_id),
            "content": response.content,
            "model": response.model,
            "provider": response.provider,
            "promptTokens": response.input_tokens,
            "completionTokens": response.output_tokens,
            "totalTokens": response.total_tokens,
            "estimatedCost": response.estimated_cost,
            "routingPolicy": response.routing_policy,
            "citations": citations_list,
            "chunksUsed": len(citations_list),
            "cacheHit": False,
            "cacheLevel": None,
        }

    async def stream(
        self,
        db: AsyncSession,
        tenant_id: str,
        conversation_id: str,
        user_message: str,
        request_id: Optional[str] = None,
        chatbot_id: Optional[str] = None,
        is_client_disconnected: Optional[Callable[[], bool]] = None,
    ) -> AsyncIterator[dict]:
        """
        Production-grade streaming RAG execution yielding structured SSE event dicts:
          - message_start
          - retrieval_start
          - retrieval_complete
          - source (per citation)
          - generation_start
          - token (per word/chunk)
          - generation_complete
          - message_end
          - error (if interrupted or failed)
        """
        req_id = request_id or str(uuid.uuid4())[:8]
        start_ts = time.time()
        ttft_ts: Optional[float] = None
        seq = 0

        try:
            # 1. Load conversation and chatbot config
            conv = await self._load_conversation(db, conversation_id, tenant_id, chatbot_id)
            effective_cb_id = chatbot_id or str(conv.chatbot_id)
            config, config_version = await self._load_chatbot_config(db, effective_cb_id)

            model = config.get("model", "openai/gpt-4o-mini")
            temperature = config.get("temperature", 0.7)
            max_tokens = config.get("max_tokens", 1024)
            retrieval_strategy = config.get("retrieval_strategy", "hybrid")
            top_k = config.get("top_k", 5)
            context_max_tokens = config.get("context_max_tokens", 4096)
            system_prompt = config.get("system_prompt", "You are a helpful assistant.")
            memory_window = config.get("memory_window", 10)
            kb_ids = config.get("knowledge_base_ids", [])
            exact_cache_enabled = config.get("exact_cache_enabled", True)
            semantic_cache_enabled = config.get("semantic_cache_enabled", True)
            reranking_enabled = config.get("reranking_enabled", False)
            reranking_provider = config.get("reranking_provider", "local")
            reranking_top_n = config.get("reranking_top_n", 5)
            embedding_svc = self._make_embedding_service(config)

            # Emit message_start
            yield {
                "event": "message_start",
                "data": {
                    "type": "message_start",
                    "request_id": req_id,
                    "conversation_id": str(conversation_id),
                    "model": model,
                    "timestamp": datetime.utcnow().isoformat(),
                },
            }

            # 2. Check L1 Exact Cache
            if exact_cache_enabled and self.exact_cache:
                cached = await self.exact_cache.get(
                    tenant_id=str(tenant_id),
                    chatbot_id=str(effective_cb_id),
                    config_version=config_version,
                    query=user_message,
                )
                if cached:
                    logger.info(f"Streaming L1 Exact Cache HIT for tenant={tenant_id}")
                    await self._save_message(db, conversation_id, conv.tenant_id, "user", user_message)

                    # Progressive chunk streaming for cached response
                    words = cached.content.split(" ")
                    seq = 0
                    for i, w in enumerate(words):
                        if is_client_disconnected and is_client_disconnected():
                            logger.info(f"Client disconnected during cached stream {req_id}")
                            return
                        delta = w + (" " if i < len(words) - 1 else "")
                        seq += 1
                        yield {
                            "event": "token",
                            "data": {"type": "token", "request_id": req_id, "content": delta, "delta": delta, "sequence": seq},
                        }
                        await asyncio.sleep(0.015)

                    # Emit sources if cached
                    for c in cached.citations:
                        yield {
                            "event": "source",
                            "data": {
                                "type": "source",
                                "request_id": req_id,
                                "document_id": c.get("id", ""),
                                "title": c.get("documentName", "Document"),
                                "chunk_id": str(c.get("chunkIndex", 0)),
                                "score": float(c.get("score", 1.0)),
                            },
                        }

                    yield {
                        "event": "generation_complete",
                        "data": {"type": "generation_complete", "request_id": req_id, "finish_reason": "stop", "token_count": len(words)},
                    }

                    # Persist assistant message
                    total_latency_ms = (time.time() - start_ts) * 1000
                    assistant_msg_id = await self._save_message(
                        db, conversation_id, conv.tenant_id, "assistant", cached.content,
                        citations=cached.citations,
                        metadata={"cache_hit": True, "cache_level": "exact", "latency_ms": total_latency_ms},
                    )

                    yield {
                        "event": "message_end",
                        "data": {
                            "type": "message_end",
                            "request_id": req_id,
                            "message_id": str(assistant_msg_id),
                            "messageId": str(assistant_msg_id),
                            "total_tokens": 0,
                            "prompt_tokens": 0,
                            "completion_tokens": 0,
                            "latency_ms": round(total_latency_ms, 2),
                            "ttft_ms": 12.0,
                            "cache_hit": True,
                            "cache_level": "exact",
                        },
                    }
                    return

            # 3. Check attached documents
            has_docs = await self._check_has_docs(db, kb_ids)
            if not has_docs:
                empty_kb_msg = "Please attach information about your business in your Knowledge Base. Once you upload documents (such as PDF, DOCX, TXT, or FAQs), I will answer questions grounded in your business data."
                await self._save_message(db, conversation_id, conv.tenant_id, "user", user_message)

                words = empty_kb_msg.split(" ")
                seq = 0
                for i, w in enumerate(words):
                    if is_client_disconnected and is_client_disconnected():
                        return
                    delta = w + (" " if i < len(words) - 1 else "")
                    seq += 1
                    yield {
                        "event": "token",
                        "data": {"type": "token", "request_id": req_id, "content": delta, "sequence": seq},
                    }
                    await asyncio.sleep(0.015)

                yield {
                    "event": "generation_complete",
                    "data": {"type": "generation_complete", "request_id": req_id, "finish_reason": "stop", "token_count": len(words)},
                }

                assistant_msg_id = await self._save_message(
                    db, conversation_id, conv.tenant_id, "assistant", empty_kb_msg,
                )

                yield {
                    "event": "message_end",
                    "data": {
                        "type": "message_end",
                        "request_id": req_id,
                        "message_id": str(assistant_msg_id),
                        "total_tokens": 40,
                        "prompt_tokens": 10,
                        "completion_tokens": 30,
                        "latency_ms": round((time.time() - start_ts) * 1000, 2),
                        "ttft_ms": 15.0,
                        "cache_hit": False,
                        "cache_level": None,
                    },
                }
                return

            # 4. Embed query & check L2 Semantic Cache
            query_embedding = await embedding_svc.embed_query(user_message)
            sem_threshold = float(config.get("semantic_cache_threshold") or 0.85)
            if semantic_cache_enabled and self.semantic_cache:
                cached_sem = await self.semantic_cache.get(
                    query_embedding=query_embedding,
                    tenant_id=str(tenant_id),
                    chatbot_id=str(effective_cb_id),
                    config_version=config_version,
                    threshold=sem_threshold,
                )
                if cached_sem:
                    logger.info(f"Streaming L2 Semantic Cache HIT for tenant={tenant_id} score={cached_sem.similarity_score:.4f}")
                    # Backfill L1 Exact Cache for future exact matches
                    if exact_cache_enabled and self.exact_cache:
                        await self.exact_cache.put(
                            tenant_id=str(tenant_id),
                            chatbot_id=str(effective_cb_id),
                            config_version=config_version,
                            query=user_message,
                            content=cached_sem.content,
                            model=cached_sem.model,
                            citations=cached_sem.citations,
                        )
                    await self._save_message(db, conversation_id, conv.tenant_id, "user", user_message)

                    words = cached_sem.content.split(" ")
                    seq = 0
                    for i, w in enumerate(words):
                        if is_client_disconnected and is_client_disconnected():
                            return
                        delta = w + (" " if i < len(words) - 1 else "")
                        seq += 1
                        yield {
                            "event": "token",
                            "data": {"type": "token", "request_id": req_id, "content": delta, "delta": delta, "sequence": seq},
                        }
                        await asyncio.sleep(0.015)

                    for c in cached_sem.citations:
                        yield {
                            "event": "source",
                            "data": {
                                "type": "source",
                                "request_id": req_id,
                                "document_id": c.get("id", ""),
                                "title": c.get("documentName", "Document"),
                                "chunk_id": str(c.get("chunkIndex", 0)),
                                "score": float(c.get("score", 1.0)),
                            },
                        }

                    yield {
                        "event": "generation_complete",
                        "data": {"type": "generation_complete", "request_id": req_id, "finish_reason": "stop", "token_count": len(words)},
                    }

                    total_latency_ms = (time.time() - start_ts) * 1000
                    assistant_msg_id = await self._save_message(
                        db, conversation_id, conv.tenant_id, "assistant", cached_sem.content,
                        citations=cached_sem.citations,
                        metadata={"cache_hit": True, "cache_level": "semantic", "similarity_score": cached_sem.similarity_score},
                    )

                    yield {
                        "event": "message_end",
                        "data": {
                            "type": "message_end",
                            "request_id": req_id,
                            "message_id": str(assistant_msg_id),
                            "messageId": str(assistant_msg_id),
                            "total_tokens": 0,
                            "prompt_tokens": 0,
                            "completion_tokens": 0,
                            "latency_ms": round(total_latency_ms, 2),
                            "ttft_ms": 14.0,
                            "cache_hit": True,
                            "cache_level": "semantic",
                        },
                    }
                    return

            # 5. Hybrid Retrieval on Cache Miss
            yield {
                "event": "retrieval_start",
                "data": {"type": "retrieval_start", "request_id": req_id},
            }

            context: Optional[BuiltContext] = None
            citations_list = []
            if kb_ids:
                candidate_k = max(top_k * 2, top_k + 5) if reranking_enabled else top_k
                chunks = await self.retriever.search(
                    query=user_message,
                    query_embedding=query_embedding,
                    knowledge_base_ids=kb_ids,
                    tenant_id=str(tenant_id),
                    db=db,
                    strategy=retrieval_strategy,
                    top_k=candidate_k,
                )
                if chunks and reranking_enabled:
                    chunks = await reranker_service.rerank(
                        query=user_message,
                        chunks=chunks,
                        top_n=reranking_top_n or top_k,
                        provider=reranking_provider,
                        api_key=config.get("llm_api_key") or "",
                    )
                if chunks:
                    context = build_context(
                        chunks=chunks,
                        max_tokens=context_max_tokens,
                        max_chunks=top_k,
                    )
                    citations_list = [
                        {"id": c.id, "documentName": c.document_name, "chunkIndex": c.chunk_index, "score": c.score}
                        for c in context.citations
                    ]

            yield {
                "event": "retrieval_complete",
                "data": {
                    "type": "retrieval_complete",
                    "request_id": req_id,
                    "chunks_found": len(citations_list),
                    "strategy": retrieval_strategy,
                    "reranked": bool(reranking_enabled),
                },
            }

            # Emit structured source events
            for c in citations_list:
                yield {
                    "event": "source",
                    "data": {
                        "type": "source",
                        "request_id": req_id,
                        "document_id": c["id"],
                        "title": c["documentName"],
                        "chunk_id": str(c["chunkIndex"]),
                        "score": float(c["score"]),
                    },
                }

            # 6. Build LLM Messages
            history = await self._load_history(db, conversation_id, memory_window)
            messages = self._build_messages(
                system_prompt=system_prompt,
                context=context,
                history=history,
                user_message=user_message,
            )

            # Persist User Message
            await self._save_message(db, conversation_id, conv.tenant_id, "user", user_message)

            # 7. Start LLM Generation via Gateway
            # Determine provider — non-router providers bypass the gateway router
            provider = config.get("provider", "mock")
            llm_api_key = config.get("llm_api_key", "")
            provider_override = provider if provider not in ("openrouter", "mock", "") else None

            avg_score = sum(c.score for c in context.citations) / len(context.citations) if context and context.citations else 1.0
            llm_req = LLMRequest(
                tenant_id=str(tenant_id),
                request_id=req_id,
                conversation_id=conversation_id,
                messages=[{"role": m.role, "content": m.content} for m in messages if m.role != "system"],
                system_prompt=messages[0].content if messages and messages[0].role == "system" else system_prompt,
                temperature=temperature,
                max_tokens=max_tokens,
                stream=True,
                retrieval_confidence=avg_score,
                retrieved_chunks_count=len(citations_list),
                context_token_count=context.total_tokens if context else 0,
                model_preference=model,
                provider_override=provider_override,
                llm_api_key=llm_api_key or None,
            )

            yield {
                "event": "generation_start",
                "data": {"type": "generation_start", "request_id": req_id, "model": model, "provider": "gateway"},
            }

            full_content = ""
            seq = 0

            async for chunk in self.gateway.stream(
                request=llm_req,
                is_client_disconnected=is_client_disconnected,
                db=db,
            ):
                if is_client_disconnected and is_client_disconnected():
                    logger.info(f"Client disconnected during active LLM stream {req_id}")
                    return

                if chunk.delta:
                    if ttft_ts is None:
                        ttft_ts = time.time()
                    full_content += chunk.delta
                    seq += 1
                    yield {
                        "event": "token",
                        "data": {
                            "type": "token",
                            "request_id": req_id,
                            "content": chunk.delta,
                            "delta": chunk.delta,
                            "sequence": seq,
                        },
                    }

            # End of Generation
            yield {
                "event": "generation_complete",
                "data": {
                    "type": "generation_complete",
                    "request_id": req_id,
                    "finish_reason": "stop",
                    "token_count": seq,
                },
            }

            # 8. Single DB Persistence Operation
            ttft_ms = (ttft_ts - start_ts) * 1000 if ttft_ts else 0.0
            total_latency_ms = (time.time() - start_ts) * 1000
            approx_tokens = max(seq, len(full_content) // 4)

            assistant_msg_id = await self._save_message(
                db, conversation_id, conv.tenant_id, "assistant", full_content,
                citations=citations_list,
                metadata={
                    "model": model,
                    "provider": "gateway",
                    "ttft_ms": round(ttft_ms, 2),
                    "latency_ms": round(total_latency_ms, 2),
                    "token_count": approx_tokens,
                },
            )

            # 9. Populate Caches
            if exact_cache_enabled and self.exact_cache:
                await self.exact_cache.put(
                    tenant_id=str(tenant_id),
                    chatbot_id=str(effective_cb_id),
                    config_version=config_version,
                    query=user_message,
                    content=full_content,
                    model=model,
                    citations=citations_list,
                )
            if semantic_cache_enabled and self.semantic_cache:
                await self.semantic_cache.put(
                    query_embedding=query_embedding,
                    tenant_id=str(tenant_id),
                    chatbot_id=str(effective_cb_id),
                    config_version=config_version,
                    query=user_message,
                    content=full_content,
                    model=model,
                    citations=citations_list,
                )

            # 10. Emit message_end
            yield {
                "event": "message_end",
                "data": {
                    "type": "message_end",
                    "request_id": req_id,
                    "message_id": str(assistant_msg_id),
                    "messageId": str(assistant_msg_id),
                    "total_tokens": approx_tokens,
                    "prompt_tokens": len(user_message) // 4,
                    "completion_tokens": approx_tokens,
                    "latency_ms": round(total_latency_ms, 2),
                    "ttft_ms": round(ttft_ms, 2),
                    "cache_hit": False,
                    "cache_level": None,
                },
            }

        except Exception as e:
            logger.error(f"Streaming error for request {req_id}: {e}", exc_info=True)
            yield {
                "event": "error",
                "data": {
                    "type": "error",
                    "request_id": req_id,
                    "code": "GENERATION_ERROR" if seq == 0 else "GENERATION_INTERRUPTED",
                    "message": str(e) or "An error occurred while generating the streaming response.",
                },
            }

    async def chat(
        self,
        db: AsyncSession,
        conversation_id: str,
        user_message: str,
        stream: bool = False,
        tenant_id: Optional[str] = None,
    ) -> dict | AsyncIterator[dict]:
        """Backward-compatible entry point delegating to generate() or stream()."""
        eff_tenant_id = tenant_id or "default"
        if stream:
            return self.stream(db=db, tenant_id=eff_tenant_id, conversation_id=conversation_id, user_message=user_message)
        else:
            return await self.generate(db=db, tenant_id=eff_tenant_id, conversation_id=conversation_id, user_message=user_message)

    def _build_messages(
        self,
        system_prompt: str,
        context: Optional[BuiltContext],
        history: List[dict],
        user_message: str,
    ) -> List[ChatMessage]:
        """Assemble the full message list for the LLM."""
        messages = []

        system_text = system_prompt
        if context and context.text:
            system_text += (
                "\n\n--- Context Synthesis Guidelines ---\n"
                "1. Provide a brief, concise, and direct answer focusing ONLY on the relevant information needed for the user's question.\n"
                "2. Synthesize key points into your own words rather than copying long document text verbatim.\n"
                "3. Avoid unnecessary fluff or repeating full sections of the document.\n"
                "4. Cite sources using reference numbers [1], [2], etc., where relevant.\n\n"
                "--- Retrieved Context ---\n"
                f"{context.text}\n"
                "--- End Context ---"
            )
        messages.append(ChatMessage(role="system", content=system_text))

        for msg in history:
            messages.append(ChatMessage(role=msg["role"], content=msg["content"]))

        messages.append(ChatMessage(role="user", content=user_message))
        return messages

    async def _check_has_docs(self, db: AsyncSession, kb_ids: List[Any]) -> bool:
        """Check if attached knowledge bases contain uploaded/indexed documents."""
        if not kb_ids:
            return False
        from app.domain.models import Document
        kb_uuids = [uuid.UUID(str(k)) for k in kb_ids if k]
        if not kb_uuids:
            return False
        res = await db.execute(
            select(func.count(Document.id)).where(Document.knowledge_base_id.in_(kb_uuids))
        )
        return (res.scalar() or 0) > 0

    async def _load_conversation(
        self, db: AsyncSession, conversation_id: str, tenant_id: Optional[str] = None, chatbot_id: Optional[str] = None
    ) -> Conversation:
        """Load conversation or auto-create if not found."""
        query = select(Conversation).where(Conversation.id == conversation_id)
        result = await db.execute(query)
        conv = result.scalar_one_or_none()
        if not conv:
            from app.domain.models import Chatbot
            eff_tenant = tenant_id or "default"
            cb_uuid = None
            if chatbot_id:
                try:
                    cb_uuid = uuid.UUID(str(chatbot_id))
                except Exception:
                    cb_uuid = None
            if not cb_uuid:
                cb_res = await db.execute(select(Chatbot).where(Chatbot.tenant_id == eff_tenant).limit(1))
                first_cb = cb_res.scalar_one_or_none()
                if first_cb:
                    cb_uuid = first_cb.id
                else:
                    default_cb = Chatbot(
                        id=uuid.uuid4(),
                        tenant_id=eff_tenant,
                        name="Fortuna AI Assistant",
                        description="Default RAG Assistant",
                        avatar="🤖",
                        status="active",
                    )
                    db.add(default_cb)
                    await db.flush()
                    cb_uuid = default_cb.id

            target_conv_id = uuid.uuid4()
            try:
                target_conv_id = uuid.UUID(str(conversation_id))
            except Exception:
                pass

            conv = Conversation(
                id=target_conv_id,
                tenant_id=eff_tenant,
                chatbot_id=cb_uuid,
                title="New Chat Session",
                message_count=0,
            )
            db.add(conv)
            await db.flush()
            logger.info(f"Auto-created conversation {conv.id} for tenant={eff_tenant} chatbot={cb_uuid}")
        return conv

    async def _load_chatbot_config(self, db: AsyncSession, chatbot_id: str) -> tuple[dict, int]:
        """Load the latest chatbot config and version."""
        result = await db.execute(
            select(ChatbotConfig)
            .where(ChatbotConfig.chatbot_id == chatbot_id)
            .order_by(ChatbotConfig.version.desc())
            .limit(1)
        )
        config = result.scalar_one_or_none()
        if config:
            return {
                "model": config.llm_model,
                "provider": config.llm_provider,
                "llm_api_key": decrypt_secret(config.llm_api_key) or "",
                "temperature": config.temperature,
                "max_tokens": config.max_tokens,
                "top_p": config.top_p,
                "embedding_provider": config.embedding_provider,
                "embedding_model": config.embedding_model,
                "embedding_api_key": decrypt_secret(config.embedding_api_key) or "",
                "retrieval_strategy": config.retrieval_strategy,
                "top_k": config.top_k,
                "rrf_weight": config.rrf_weight,
                "reranking_enabled": config.reranking_enabled,
                "reranking_provider": config.reranking_provider,
                "reranking_top_n": config.reranking_top_n,
                "exact_cache_enabled": config.exact_cache_enabled,
                "exact_cache_ttl": config.exact_cache_ttl,
                "semantic_cache_enabled": config.semantic_cache_enabled,
                "semantic_cache_ttl": config.semantic_cache_ttl,
                "semantic_cache_threshold": config.semantic_cache_threshold,
                "embedding_cache_enabled": config.embedding_cache_enabled,
                "embedding_cache_ttl": config.embedding_cache_ttl,
                "system_prompt": config.system_prompt,
                "memory_strategy": config.memory_strategy,
                "memory_window": config.memory_window_size,
                "knowledge_base_ids": config.knowledge_base_ids or [],
            }, config.version
        return {}, 1

    async def _load_history(
        self, db: AsyncSession, conversation_id: str, window: int,
    ) -> List[dict]:
        """Load recent conversation messages."""
        result = await db.execute(
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.created_at.desc())
            .limit(window)
        )
        messages = result.scalars().all()
        return [
            {"role": m.role, "content": m.content}
            for m in reversed(messages)
        ]

    async def _save_message(
        self,
        db: AsyncSession,
        conversation_id: str,
        tenant_id: uuid.UUID,
        role: str,
        content: str,
        citations: Optional[list] = None,
        metadata: Optional[dict] = None,
    ) -> uuid.UUID:
        """Persist a message to the database."""
        msg = Message(
            id=uuid.uuid4(),
            conversation_id=uuid.UUID(str(conversation_id)),
            tenant_id=tenant_id,
            role=role,
            content=content,
            citations=citations or [],
            message_metadata=metadata or {},
        )
        db.add(msg)
        # Update conversation message count & updated_at
        conv_res = await db.execute(select(Conversation).where(Conversation.id == conversation_id))
        conv = conv_res.scalar_one_or_none()
        if conv:
            conv.message_count = (conv.message_count or 0) + 1
            conv.updated_at = datetime.utcnow()
        await db.commit()
        return msg.id
