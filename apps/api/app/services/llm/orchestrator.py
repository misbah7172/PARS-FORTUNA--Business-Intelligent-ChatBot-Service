"""Chat orchestrator — full RAG pipeline: query -> retrieve -> build context -> LLM -> stream.

This is the core engine that connects all Phase D-F components into a single
coherent chat pipeline with streaming support.
"""

from __future__ import annotations
import uuid
import logging
from datetime import datetime
from typing import AsyncIterator, Optional, List

from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.models import Conversation, Message, Chatbot, ChatbotConfig
from app.services.llm.provider import BaseLLMProvider, ChatMessage, LLMGenerationResponse, LLMStreamChunk
from app.services.embedding_service import EmbeddingService
from app.services.retrieval.hybrid_retriever import HybridRetriever
from app.services.retrieval.context_builder import build_context, BuiltContext

from sqlalchemy import select, func

logger = logging.getLogger(__name__)


class ChatOrchestrator:
    """
    Full RAG chat pipeline orchestrator.

    Pipeline flow:
      1. Load chatbot config (system prompt, model, retrieval settings)
      2. Load conversation history (memory window)
      3. Embed user query
      4. Retrieve relevant chunks (vector/keyword/hybrid)
      5. Build context with citations
      6. Construct full prompt (system + context + history + query)
      7. Generate or stream LLM response
      8. Persist user message and assistant response
    """

    def __init__(
        self,
        llm: BaseLLMProvider,
        embedding_service: EmbeddingService,
        hybrid_retriever: HybridRetriever,
    ):
        self.llm = llm
        self.embedding = embedding_service
        self.retriever = hybrid_retriever

    async def chat(
        self,
        db: AsyncSession,
        conversation_id: str,
        user_message: str,
        stream: bool = False,
    ) -> dict | AsyncIterator[dict]:
        """
        Process a chat message through the full RAG pipeline.

        Args:
            db: Database session
            conversation_id: Active conversation ID
            user_message: User's question/message
            stream: If True, return an async generator of SSE events

        Returns:
            dict with response (non-stream) or AsyncIterator of event dicts (stream)
        """
        # 1. Load conversation and chatbot config
        conv = await self._load_conversation(db, conversation_id)
        config = await self._load_chatbot_config(db, str(conv.chatbot_id))

        # 2. Extract settings from config
        model = config.get("model", "mock")
        temperature = config.get("temperature", 0.7)
        max_tokens = config.get("max_tokens", 1024)
        retrieval_strategy = config.get("retrieval_strategy", "hybrid")
        top_k = config.get("top_k", 5)
        context_max_tokens = config.get("context_max_tokens", 4096)
        system_prompt = config.get("system_prompt", "You are a helpful assistant.")
        memory_window = config.get("memory_window", 10)
        kb_ids = config.get("knowledge_base_ids", [])

        # 3. Build conversation history
        history = await self._load_history(db, conversation_id, memory_window)

        # 4. Check if attached KBs have any uploaded/indexed documents
        has_docs = False
        if kb_ids:
            from app.domain.models import Document
            kb_uuids = [uuid.UUID(str(k)) for k in kb_ids if k]
            if kb_uuids:
                doc_cnt_res = await db.execute(
                    select(func.count(Document.id)).where(Document.knowledge_base_id.in_(kb_uuids))
                )
                has_docs = (doc_cnt_res.scalar() or 0) > 0

        # If client has not attached any business data yet, return the required prompt
        if not has_docs:
            empty_kb_msg = "Please attach information about your business in your Knowledge Base. Once you upload documents (such as PDF, DOCX, TXT, or FAQs), I will answer questions grounded in your business data."
            user_msg_id = await self._save_message(db, conversation_id, conv.tenant_id, "user", user_message)
            if stream:
                async def _stream_empty_msg():
                    words = empty_kb_msg.split(" ")
                    for i, w in enumerate(words):
                        delta = w + (" " if i < len(words) - 1 else "")
                        yield {"event": "token", "data": {"delta": delta}}
                    assistant_msg_id = await self._save_message(
                        db, conversation_id, conv.tenant_id, "assistant", empty_kb_msg,
                    )
                    yield {
                        "event": "done",
                        "data": {
                            "messageId": str(assistant_msg_id),
                            "content": empty_kb_msg,
                            "model": model,
                            "provider": self.llm.provider_name,
                            "citations": [],
                            "chunksUsed": 0,
                        },
                    }
                return _stream_empty_msg()
            else:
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
                }

        # 5. Retrieve context from client's embedded data
        context: Optional[BuiltContext] = None
        if kb_ids:
            query_embedding = await self.embedding.embed_query(user_message)
            chunks = await self.retriever.search(
                query=user_message,
                query_embedding=query_embedding,
                knowledge_base_ids=kb_ids,
                tenant_id=str(conv.tenant_id),
                db=db,
                strategy=retrieval_strategy,
                top_k=top_k,
            )
            if chunks:
                context = build_context(
                    chunks=chunks,
                    max_tokens=context_max_tokens,
                    max_chunks=top_k,
                )

        # 5. Construct messages
        messages = self._build_messages(
            system_prompt=system_prompt,
            context=context,
            history=history,
            user_message=user_message,
        )

        # 6. Persist user message
        user_msg_id = await self._save_message(db, conversation_id, conv.tenant_id, "user", user_message)

        # 7. Generate or stream
        if stream:
            return self._stream_response(
                db=db,
                conversation_id=conversation_id,
                tenant_id=conv.tenant_id,
                messages=messages,
                model=model,
                temperature=temperature,
                max_tokens=max_tokens,
                context=context,
            )
        else:
            response = await self.llm.generate(
                messages=messages,
                model=model,
                temperature=temperature,
                max_tokens=max_tokens,
            )

            # Persist assistant response
            assistant_msg_id = await self._save_message(
                db, conversation_id, conv.tenant_id, "assistant", response.content,
            )

            return {
                "messageId": str(assistant_msg_id),
                "content": response.content,
                "model": response.model,
                "provider": self.llm.provider_name,
                "promptTokens": response.prompt_tokens,
                "completionTokens": response.completion_tokens,
                "totalTokens": response.total_tokens,
                "citations": [
                    {"id": c.id, "documentName": c.document_name, "chunkIndex": c.chunk_index, "score": c.score}
                    for c in (context.citations if context else [])
                ],
                "chunksUsed": context.chunks_used if context else 0,
            }

    async def _stream_response(
        self,
        db: AsyncSession,
        conversation_id: str,
        tenant_id: uuid.UUID,
        messages: List[ChatMessage],
        model: str,
        temperature: float,
        max_tokens: int,
        context: Optional[BuiltContext],
    ) -> AsyncIterator[dict]:
        """Stream LLM response token by token as SSE events."""
        full_content = ""

        async for chunk in self.llm.stream(
            messages=messages,
            model=model,
            temperature=temperature,
            max_tokens=max_tokens,
        ):
            if chunk.delta:
                full_content += chunk.delta
                yield {
                    "event": "token",
                    "data": {"delta": chunk.delta},
                }

            if chunk.finish_reason == "stop":
                # Persist full response
                assistant_msg_id = await self._save_message(
                    db, conversation_id, tenant_id, "assistant", full_content,
                )
                yield {
                    "event": "done",
                    "data": {
                        "messageId": str(assistant_msg_id),
                        "content": full_content,
                        "model": model,
                        "provider": self.llm.provider_name,
                        "citations": [
                            {"id": c.id, "documentName": c.document_name, "chunkIndex": c.chunk_index, "score": c.score}
                            for c in (context.citations if context else [])
                        ],
                        "chunksUsed": context.chunks_used if context else 0,
                    },
                }
                return

    def _build_messages(
        self,
        system_prompt: str,
        context: Optional[BuiltContext],
        history: List[dict],
        user_message: str,
    ) -> List[ChatMessage]:
        """Assemble the full message list for the LLM."""
        messages = []

        # System prompt with context injection
        system_text = system_prompt
        if context and context.text:
            system_text += (
                "\n\n--- Retrieved Context ---\n"
                "Use the following information to answer the user's question. "
                "Cite sources using the reference numbers [1], [2], etc.\n\n"
                f"{context.text}\n"
                "--- End Context ---"
            )
        messages.append(ChatMessage(role="system", content=system_text))

        # Conversation history
        for msg in history:
            messages.append(ChatMessage(role=msg["role"], content=msg["content"]))

        # Current user message
        messages.append(ChatMessage(role="user", content=user_message))

        return messages

    async def _load_conversation(self, db: AsyncSession, conversation_id: str) -> Conversation:
        """Load conversation or raise."""
        result = await db.execute(
            select(Conversation).where(Conversation.id == conversation_id)
        )
        conv = result.scalar_one_or_none()
        if not conv:
            raise ValueError(f"Conversation {conversation_id} not found")
        return conv

    async def _load_chatbot_config(self, db: AsyncSession, chatbot_id: str) -> dict:
        """Load the latest chatbot config."""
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
                "temperature": config.temperature,
                "max_tokens": config.max_tokens,
                "top_p": config.top_p,
                "embedding_provider": config.embedding_provider,
                "embedding_model": config.embedding_model,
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
            }
        return {}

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
        # Reverse to chronological order
        return [
            {"role": m.role, "content": m.content}
            for m in reversed(messages)
        ]

    async def _save_message(
        self, db: AsyncSession, conversation_id: str, tenant_id: uuid.UUID, role: str, content: str,
    ) -> uuid.UUID:
        """Persist a message to the database."""
        msg = Message(
            id=uuid.uuid4(),
            conversation_id=uuid.UUID(str(conversation_id)),
            tenant_id=tenant_id,
            role=role,
            content=content,
        )
        db.add(msg)
        await db.commit()
        return msg.id
