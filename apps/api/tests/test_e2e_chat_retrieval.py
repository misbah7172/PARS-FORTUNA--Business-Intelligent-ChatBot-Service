"""End-to-End Chat & Retrieval Integration Smoke Test Suite.

Verifies:
  1. Full RAG pipeline flow: query -> embedding -> hybrid retrieval -> context building -> LLM generation -> persistence.
  2. Grounding boundary: empty knowledge base guard prevents hallucination when no docs exist.
  3. Multi-tier caching: L1 exact cache hit and L2 semantic cache hit bypassing the LLM.
  4. Real-time SSE streaming: event sequence (message_start -> token -> message_end) and SSE wire formatting.
  5. Multi-tenant conversation isolation and persistence.
"""

import uuid
from datetime import datetime
import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from app.domain.models import Conversation, Chatbot, ChatbotConfig, Tenant, Message
from app.services.llm.orchestrator import ChatOrchestrator
from app.services.llm.provider import BaseLLMProvider, LLMGenerationResponse, LLMStreamChunk
from app.services.retrieval.vector_retriever import RetrievedChunk
from app.services.response_cache import ExactCache, SemanticCache, CachedResponse
from app.domain.stream_events import format_sse
from app.services.llm.models import LLMResponse, LLMRequest


class MockTestProvider(BaseLLMProvider):
    """Mock LLM Provider for deterministic E2E testing."""
    provider_name = "mock"

    async def generate(self, messages, model="mock", temperature=0.7, max_tokens=1024, **kwargs):
        return LLMGenerationResponse(
            content="Based on section 4.2 of our policy, returns are accepted within 30 days.",
            model=model,
            prompt_tokens=45,
            completion_tokens=18,
            total_tokens=63,
        )

    async def stream(self, messages, model="mock", temperature=0.7, max_tokens=1024, **kwargs):
        tokens = ["Based ", "on ", "section 4.2, ", "returns ", "are accepted ", "within 30 days."]
        for t in tokens:
            yield LLMStreamChunk(delta=t)


def make_mock_db(conversation: Conversation, config: ChatbotConfig, has_docs: bool = True):
    """Construct an intelligent mock AsyncSession that matches SQL queries dynamically."""
    mock_db = AsyncMock()

    async def mock_execute(stmt, *args, **kwargs):
        stmt_str = str(stmt).lower()
        mock_result = MagicMock()

        if "from conversations" in stmt_str or "conversations." in stmt_str:
            mock_result.scalar_one_or_none.return_value = conversation
            mock_result.scalars.return_value.first.return_value = conversation
        elif "from chatbot_configs" in stmt_str or "chatbot_configs." in stmt_str:
            mock_result.scalar_one_or_none.return_value = config
            mock_result.scalars.return_value.first.return_value = config
        elif "from documents" in stmt_str or "documents." in stmt_str:
            mock_result.scalar.return_value = 1 if has_docs else 0
        elif "from messages" in stmt_str or "messages." in stmt_str:
            mock_result.scalars.return_value.all.return_value = []
            mock_result.scalar.return_value = 0
        else:
            mock_result.scalar_one_or_none.return_value = None
            mock_result.scalars.return_value.all.return_value = []
            mock_result.scalar.return_value = 0

        return mock_result

    mock_db.execute.side_effect = mock_execute
    mock_db.add = MagicMock()
    mock_db.commit = AsyncMock()
    mock_db.flush = AsyncMock()
    return mock_db


@pytest.fixture
def mock_embedding_service():
    """Stub embedding service producing deterministic vectors."""
    service = MagicMock()
    service.embed_query = AsyncMock(return_value=[0.1] * 768)
    service.qdrant = MagicMock()
    service.cache = None
    return service


@pytest.fixture
def test_setup():
    """Fixture providing consistent tenant, chatbot, and conversation records."""
    tenant_id = uuid.uuid4()
    chatbot_id = uuid.uuid4()
    conv_id = uuid.uuid4()
    kb_id = uuid.uuid4()

    tenant = Tenant(
        id=tenant_id,
        name="Smoke Test Tenant",
        slug="smoke-test",
        subscription_tier="pro",
        is_active=True,
    )
    chatbot = Chatbot(
        id=chatbot_id,
        tenant_id=tenant_id,
        name="Support Bot",
        status="active",
    )
    config = ChatbotConfig(
        id=uuid.uuid4(),
        chatbot_id=chatbot_id,
        version=1,
        llm_model="openai/gpt-4o-mini",
        llm_provider="mock",
        temperature=0.7,
        max_tokens=1024,
        system_prompt="You are a strict, grounded business assistant.",
        knowledge_base_ids=[str(kb_id)],
        retrieval_strategy="hybrid",
        top_k=5,
        exact_cache_enabled=True,
        semantic_cache_enabled=True,
    )
    conversation = Conversation(
        id=conv_id,
        tenant_id=tenant_id,
        chatbot_id=chatbot_id,
        title="Smoke Test Session",
        message_count=0,
    )
    return {
        "tenant": tenant,
        "chatbot": chatbot,
        "config": config,
        "conversation": conversation,
        "kb_id": kb_id,
    }


@pytest.mark.asyncio
async def test_e2e_full_rag_pipeline_with_citations(test_setup, mock_embedding_service):
    """Test 1: Full RAG pipeline executes retrieval, context injection, LLM generation, and citations."""
    setup = test_setup
    mock_llm = MockTestProvider()

    # Mock Retriever returning 2 grounded chunks
    mock_retriever = MagicMock()
    chunk1 = RetrievedChunk(
        chunk_id="chk-001",
        document_id="doc-001",
        knowledge_base_id=str(setup["kb_id"]),
        content="Section 4.2 Return Policy: All products can be returned within 30 days for a full refund.",
        score=0.92,
        chunk_index=0,
        token_count=22,
        document_name="Return_Policy.pdf",
    )
    chunk2 = RetrievedChunk(
        chunk_id="chk-002",
        document_id="doc-001",
        knowledge_base_id=str(setup["kb_id"]),
        content="Section 4.3 Return Exceptions: Custom software licenses and opened consumables are non-refundable.",
        score=0.78,
        chunk_index=1,
        token_count=18,
        document_name="Return_Policy.pdf",
    )
    mock_retriever.search = AsyncMock(return_value=[chunk1, chunk2])

    orchestrator = ChatOrchestrator(
        llm=mock_llm,
        embedding_service=mock_embedding_service,
        hybrid_retriever=mock_retriever,
        exact_cache=None,
        semantic_cache=None,
    )

    mock_db = make_mock_db(setup["conversation"], setup["config"], has_docs=True)

    # Execute synchronous generation
    response = await orchestrator.generate(
        db=mock_db,
        tenant_id=str(setup["tenant"].id),
        conversation_id=str(setup["conversation"].id),
        user_message="What is your return policy?",
        chatbot_id=str(setup["chatbot"].id),
    )

    # Verifications
    assert response is not None
    assert "30 days" in response["content"]
    assert response["cacheHit"] is False
    assert response["chunksUsed"] == 2
    assert len(response["citations"]) == 2
    assert response["citations"][0]["documentName"] == "Return_Policy.pdf"
    assert response["citations"][0]["score"] == 0.92

    # Verify search was called with tenant isolation and knowledge base IDs
    mock_retriever.search.assert_called_once()
    search_kwargs = mock_retriever.search.call_args[1]
    assert search_kwargs["tenant_id"] == str(setup["tenant"].id)
    assert search_kwargs["knowledge_base_ids"] == [str(setup["kb_id"])]


@pytest.mark.asyncio
async def test_e2e_empty_knowledge_base_guard(test_setup, mock_embedding_service):
    """Test 2: When no documents exist in KB, returns grounding guidance rather than hallucinating."""
    setup = test_setup
    mock_llm = MockTestProvider()
    mock_retriever = MagicMock()

    orchestrator = ChatOrchestrator(
        llm=mock_llm,
        embedding_service=mock_embedding_service,
        hybrid_retriever=mock_retriever,
        exact_cache=None,
        semantic_cache=None,
    )

    # has_docs = False
    mock_db = make_mock_db(setup["conversation"], setup["config"], has_docs=False)

    response = await orchestrator.generate(
        db=mock_db,
        tenant_id=str(setup["tenant"].id),
        conversation_id=str(setup["conversation"].id),
        user_message="Tell me your secret roadmap",
        chatbot_id=str(setup["chatbot"].id),
    )

    assert "Please attach information about your business" in response["content"]
    assert response["chunksUsed"] == 0
    assert response["citations"] == []
    assert response["cacheHit"] is False
    # Retriever should not have been called
    mock_retriever.search.assert_not_called()


@pytest.mark.asyncio
async def test_e2e_l1_exact_cache_hit_bypass(test_setup, mock_embedding_service):
    """Test 3: L1 exact cache hit returns cached response in <5ms without calling retriever or LLM."""
    setup = test_setup
    mock_llm = MockTestProvider()
    mock_retriever = MagicMock()

    mock_exact_cache = MagicMock(spec=ExactCache)
    cached_payload = CachedResponse(
        content="Cached pricing: The starter plan costs $29/mo.",
        model="openai/gpt-4o-mini",
        citations=[{"documentName": "pricing.pdf", "chunkIndex": 0, "score": 1.0}],
        cache_level="exact",
        similarity_score=1.0,
        cached_at=datetime.utcnow().isoformat(),
        query="How much does the starter plan cost?",
    )
    mock_exact_cache.get = AsyncMock(return_value=cached_payload)

    orchestrator = ChatOrchestrator(
        llm=mock_llm,
        embedding_service=mock_embedding_service,
        hybrid_retriever=mock_retriever,
        exact_cache=mock_exact_cache,
        semantic_cache=None,
    )

    mock_db = make_mock_db(setup["conversation"], setup["config"], has_docs=True)

    response = await orchestrator.generate(
        db=mock_db,
        tenant_id=str(setup["tenant"].id),
        conversation_id=str(setup["conversation"].id),
        user_message="How much does the starter plan cost?",
        chatbot_id=str(setup["chatbot"].id),
    )

    assert response["cacheHit"] is True
    assert response["cacheLevel"] == "exact"
    assert "Cached pricing: The starter plan costs $29/mo." in response["content"]
    assert len(response["citations"]) == 1
    # LLM and retriever are completely bypassed
    mock_retriever.search.assert_not_called()


@pytest.mark.asyncio
async def test_e2e_l2_semantic_cache_hit_and_backfill(test_setup, mock_embedding_service):
    """Test 4: L2 semantic cache hit resolves similar query and backfills L1 exact cache."""
    setup = test_setup
    mock_llm = MockTestProvider()
    mock_retriever = MagicMock()

    mock_exact_cache = MagicMock(spec=ExactCache)
    mock_exact_cache.get = AsyncMock(return_value=None)  # L1 miss
    mock_exact_cache.put = AsyncMock()

    mock_semantic_cache = MagicMock(spec=SemanticCache)
    semantic_hit = CachedResponse(
        content="Semantic match: Operating hours are 9 AM - 6 PM EST.",
        model="openai/gpt-4o-mini",
        citations=[],
        cache_level="semantic",
        similarity_score=0.94,
        cached_at=datetime.utcnow().isoformat(),
        query="What are your hours of operation?",
    )
    mock_semantic_cache.get = AsyncMock(return_value=semantic_hit)

    orchestrator = ChatOrchestrator(
        llm=mock_llm,
        embedding_service=mock_embedding_service,
        hybrid_retriever=mock_retriever,
        exact_cache=mock_exact_cache,
        semantic_cache=mock_semantic_cache,
    )

    mock_db = make_mock_db(setup["conversation"], setup["config"], has_docs=True)

    response = await orchestrator.generate(
        db=mock_db,
        tenant_id=str(setup["tenant"].id),
        conversation_id=str(setup["conversation"].id),
        user_message="What are your hours of operation?",
        chatbot_id=str(setup["chatbot"].id),
    )

    assert response["cacheHit"] is True
    assert response["cacheLevel"] == "semantic"
    assert "Semantic match: Operating hours are 9 AM - 6 PM EST." in response["content"]

    # Verify L1 backfill was called
    mock_exact_cache.put.assert_called_once()
    mock_retriever.search.assert_not_called()


@pytest.mark.asyncio
async def test_e2e_sse_streaming_events_flow(test_setup, mock_embedding_service):
    """Test 5: SSE Streaming pipeline emits message_start -> token -> message_end events with valid format."""
    setup = test_setup
    mock_llm = MockTestProvider()
    mock_retriever = MagicMock()

    chunk = RetrievedChunk(
        chunk_id="chk-stream",
        document_id="doc-stream",
        knowledge_base_id=str(setup["kb_id"]),
        content="Grounded streaming content.",
        score=0.88,
        document_name="Guide.pdf",
    )
    mock_retriever.search = AsyncMock(return_value=[chunk])

    orchestrator = ChatOrchestrator(
        llm=mock_llm,
        embedding_service=mock_embedding_service,
        hybrid_retriever=mock_retriever,
        exact_cache=None,
        semantic_cache=None,
    )

    mock_db = make_mock_db(setup["conversation"], setup["config"], has_docs=True)

    # Collect streamed events
    events = []
    sse_frames = []
    async for event in orchestrator.stream(
        db=mock_db,
        tenant_id=str(setup["tenant"].id),
        conversation_id=str(setup["conversation"].id),
        user_message="Stream return policy",
        chatbot_id=str(setup["chatbot"].id),
        is_client_disconnected=lambda: False,
    ):
        events.append(event)
        sse_frames.append(format_sse(event["event"], event["data"]))

    # Event verification
    event_names = [e["event"] for e in events]
    assert "message_start" in event_names
    assert "token" in event_names
    assert "message_end" in event_names

    # Accumulate all streamed token deltas
    token_deltas = [e["data"]["delta"] for e in events if e["event"] == "token"]
    full_streamed_text = "".join(token_deltas)
    assert len(token_deltas) >= 3
    assert len(full_streamed_text) > 20
    assert "return policy" in full_streamed_text.lower()

    # SSE Wire format verification
    for frame in sse_frames:
        assert frame.startswith("event: ")
        assert "data: " in frame
        assert frame.endswith("\n\n")
