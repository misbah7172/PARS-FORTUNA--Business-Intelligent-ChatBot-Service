"""Hybrid retriever — combines vector + keyword search using Reciprocal Rank Fusion."""

from __future__ import annotations
import logging
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.services.retrieval.vector_retriever import VectorRetriever, RetrievedChunk
from app.services.retrieval.keyword_retriever import KeywordRetriever

logger = logging.getLogger(__name__)


def reciprocal_rank_fusion(
    result_lists: list[list[RetrievedChunk]],
    k: int = 60,
) -> list[RetrievedChunk]:
    """
    Merge multiple ranked lists using Reciprocal Rank Fusion (RRF).

    RRF score = sum(1 / (k + rank_i)) across all lists.
    Higher is better. k=60 is the standard constant.

    Args:
        result_lists: List of ranked result lists
        k: RRF constant (default 60)

    Returns:
        Merged and re-ranked list of chunks
    """
    scores: dict[str, float] = {}
    chunk_map: dict[str, RetrievedChunk] = {}

    for results in result_lists:
        for rank, chunk in enumerate(results):
            rrf_score = 1.0 / (k + rank + 1)
            if chunk.chunk_id in scores:
                scores[chunk.chunk_id] += rrf_score
            else:
                scores[chunk.chunk_id] = rrf_score
                chunk_map[chunk.chunk_id] = chunk

    # Sort by RRF score descending
    sorted_ids = sorted(scores.keys(), key=lambda cid: scores[cid], reverse=True)

    merged = []
    for cid in sorted_ids:
        chunk = chunk_map[cid]
        chunk.score = scores[cid]
        chunk.source = "hybrid"
        merged.append(chunk)

    return merged


class HybridRetriever:
    """
    Hybrid retrieval combining vector similarity and keyword search.

    Strategies:
      - 'vector': Vector search only (Qdrant)
      - 'keyword': Keyword search only (PostgreSQL)
      - 'hybrid': Both + RRF fusion (default)
    """

    def __init__(
        self,
        vector_retriever: VectorRetriever,
        keyword_retriever: KeywordRetriever,
    ):
        self.vector = vector_retriever
        self.keyword = keyword_retriever

    async def search(
        self,
        query: str,
        query_embedding: list[float],
        knowledge_base_ids: list[str],
        tenant_id: str,
        db: AsyncSession,
        strategy: str = "hybrid",
        top_k: int = 10,
        vector_weight: float = 0.7,
        keyword_weight: float = 0.3,
        score_threshold: float = 0.0,
    ) -> list[RetrievedChunk]:
        """
        Retrieve chunks using the specified strategy.

        Args:
            query: User's search query text
            query_embedding: Pre-computed query embedding vector
            knowledge_base_ids: Filter to these knowledge bases
            tenant_id: Tenant scope
            db: Database session (for keyword search)
            strategy: 'vector', 'keyword', or 'hybrid'
            top_k: Number of results to return
            vector_weight: Weight for vector results in hybrid mode
            keyword_weight: Weight for keyword results in hybrid mode
            score_threshold: Minimum score filter

        Returns:
            List of RetrievedChunk sorted by relevance
        """
        if strategy == "vector":
            results = await self.vector.search(
                query_embedding=query_embedding,
                knowledge_base_ids=knowledge_base_ids,
                tenant_id=tenant_id,
                top_k=top_k,
                score_threshold=score_threshold,
            )
            return results

        elif strategy == "keyword":
            results = await self.keyword.search(
                db=db,
                query=query,
                knowledge_base_ids=knowledge_base_ids,
                tenant_id=tenant_id,
                top_k=top_k,
            )
            return results

        else:
            # Hybrid: fetch from both, merge with RRF
            vector_k = int(top_k * 1.5)
            keyword_k = int(top_k * 1.5)

            vector_results = await self.vector.search(
                query_embedding=query_embedding,
                knowledge_base_ids=knowledge_base_ids,
                tenant_id=tenant_id,
                top_k=vector_k,
                score_threshold=score_threshold,
            )

            keyword_results = await self.keyword.search(
                db=db,
                query=query,
                knowledge_base_ids=knowledge_base_ids,
                tenant_id=tenant_id,
                top_k=keyword_k,
            )

            logger.info(
                f"Hybrid: {len(vector_results)} vector + {len(keyword_results)} keyword"
            )

            # Apply RRF fusion
            merged = reciprocal_rank_fusion([vector_results, keyword_results])

            return merged[:top_k]
