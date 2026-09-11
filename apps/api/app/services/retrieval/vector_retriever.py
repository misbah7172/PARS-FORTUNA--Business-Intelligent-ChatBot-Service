"""Vector retriever — Qdrant similarity search with metadata filtering."""

from __future__ import annotations
import logging
from dataclasses import dataclass, field
from typing import Optional

from qdrant_client import QdrantClient
from qdrant_client.models import (
    Filter,
    FieldCondition,
    MatchValue,
    SearchParams,
)

logger = logging.getLogger(__name__)

COLLECTION_NAME = "document_chunks"


@dataclass
class RetrievedChunk:
    """A single retrieved chunk with relevance score."""
    chunk_id: str
    document_id: str
    knowledge_base_id: str
    content: str
    score: float
    chunk_index: int = 0
    token_count: int = 0
    document_name: str = ""
    source: str = "vector"  # 'vector', 'keyword', or 'hybrid'
    metadata: dict = field(default_factory=dict)


class VectorRetriever:
    """Retrieve chunks from Qdrant using vector similarity search."""

    def __init__(self, qdrant: QdrantClient):
        self.qdrant = qdrant

    async def search(
        self,
        query_embedding: list[float],
        knowledge_base_ids: list[str],
        tenant_id: str,
        top_k: int = 10,
        score_threshold: float = 0.0,
    ) -> list[RetrievedChunk]:
        """
        Search Qdrant for similar chunks.

        Args:
            query_embedding: Query vector
            knowledge_base_ids: Filter to these KBs
            tenant_id: Tenant scope
            top_k: Number of results
            score_threshold: Minimum similarity score

        Returns:
            List of RetrievedChunk sorted by score descending
        """
        # Build filter
        must_conditions = [
            FieldCondition(key="tenant_id", match=MatchValue(value=tenant_id)),
        ]

        if len(knowledge_base_ids) == 1:
            must_conditions.append(
                FieldCondition(
                    key="knowledge_base_id",
                    match=MatchValue(value=knowledge_base_ids[0]),
                )
            )

        if not query_embedding:
            return []

        search_filter = Filter(must=must_conditions)

        try:
            # Verify collection existence and dimension match
            try:
                col_info = self.qdrant.get_collection(COLLECTION_NAME)
                col_size = col_info.config.params.vectors.size
                if col_size != len(query_embedding):
                    logger.warning(
                        f"Qdrant vector dimension mismatch: collection={col_size}, query={len(query_embedding)}. Skipping vector search."
                    )
                    return []
            except Exception:
                pass

            results = self.qdrant.search(
                collection_name=COLLECTION_NAME,
                query_vector=query_embedding,
                query_filter=search_filter,
                limit=top_k,
                score_threshold=score_threshold,
                search_params=SearchParams(exact=False, hnsw_ef=128),
            )
        except Exception as e:
            logger.error(f"Qdrant search failed: {e}")
            return []

        chunks = []
        for point in results:
            payload = point.payload or {}

            # Filter by KB IDs if multiple
            if len(knowledge_base_ids) > 1:
                if payload.get("knowledge_base_id") not in knowledge_base_ids:
                    continue

            chunks.append(RetrievedChunk(
                chunk_id=payload.get("chunk_id", str(point.id)),
                document_id=payload.get("document_id", ""),
                knowledge_base_id=payload.get("knowledge_base_id", ""),
                content=payload.get("content", ""),
                score=point.score,
                chunk_index=payload.get("chunk_index", 0),
                token_count=payload.get("token_count", 0),
                document_name=payload.get("document_name", ""),
                source="vector",
            ))

        logger.info(f"Vector search: {len(chunks)} results (top_k={top_k})")
        return chunks
