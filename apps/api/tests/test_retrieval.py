"""Tests for Reranker and Retrieval enhancements."""

import pytest
from unittest.mock import AsyncMock, patch
from app.services.retrieval.vector_retriever import RetrievedChunk
from app.services.retrieval.reranker import LocalCrossScorer, RerankerService


def _create_chunk(cid: str, content: str, score: float = 0.5) -> RetrievedChunk:
    return RetrievedChunk(
        chunk_id=cid,
        document_id="doc-1",
        knowledge_base_id="kb-1",
        content=content,
        score=score,
        chunk_index=0,
        token_count=len(content.split()),
        document_name="Company_Handbook.pdf",
    )


def test_local_cross_scorer_exact_phrase_bonus():
    """Verify that chunks with exact query phrase matches are ranked at the top."""
    query = "annual leave policy"
    c1 = _create_chunk("c1", "Employees can refer to general benefits including holiday packages.", score=0.8)
    c2 = _create_chunk("c2", "The company annual leave policy permits 25 days of paid time off.", score=0.6)
    c3 = _create_chunk("c3", "Parking spaces are allocated on a first come first serve basis.", score=0.9)

    scorer = LocalCrossScorer()
    reranked = scorer.rerank(query, [c1, c2, c3], top_n=3)

    # c2 must be ranked first because of exact match "annual leave policy"
    assert len(reranked) == 3
    assert reranked[0].chunk_id == "c2"
    assert reranked[0].score > reranked[1].score
    assert "reranked" in reranked[0].source


def test_local_cross_scorer_top_n_truncation():
    """Verify reranker truncates results to top_n."""
    query = "remote work allowance"
    chunks = [
        _create_chunk(f"c{i}", f"This is document segment number {i} with remote work allowance details.")
        for i in range(10)
    ]
    scorer = LocalCrossScorer()
    reranked = scorer.rerank(query, chunks, top_n=4)

    assert len(reranked) == 4


def test_local_cross_scorer_empty_and_single():
    """Verify handling of empty or single chunk lists."""
    scorer = LocalCrossScorer()
    assert scorer.rerank("test query", [], top_n=5) == []

    single = [_create_chunk("c1", "Only one chunk available.")]
    res = scorer.rerank("test", single, top_n=5)
    assert len(res) == 1
    assert res[0].chunk_id == "c1"


@pytest.mark.asyncio
async def test_reranker_service_cohere_fallback():
    """Verify that Cohere failures gracefully fall back to local cross-scorer without raising."""
    service = RerankerService()
    query = "sick leave entitlement"
    chunks = [
        _create_chunk("c1", "Sick leave entitlement is 10 days per calendar year."),
        _create_chunk("c2", "Random office pantry guidelines."),
    ]

    # Call with cohere provider and a dummy key; HTTP request will fail, triggering fallback
    with patch("httpx.AsyncClient.post", side_effect=Exception("Connection timeout")):
        reranked = await service.rerank(
            query=query,
            chunks=chunks,
            top_n=2,
            provider="cohere",
            api_key="co-invalid-key-test",
        )

    # Should still succeed and return chunks sorted by local cross scorer
    assert len(reranked) == 2
    assert reranked[0].chunk_id == "c1"
    assert "reranked" in reranked[0].source
