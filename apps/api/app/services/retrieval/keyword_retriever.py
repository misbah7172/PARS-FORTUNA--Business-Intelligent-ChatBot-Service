"""Keyword retriever — PostgreSQL full-text search on document_chunks."""

from __future__ import annotations
import logging
from sqlalchemy import select, text, func, cast, String
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.models import DocumentChunk, Document
from app.services.retrieval.vector_retriever import RetrievedChunk

logger = logging.getLogger(__name__)


class KeywordRetriever:
    """Retrieve chunks using PostgreSQL ILIKE keyword matching."""

    async def search(
        self,
        db: AsyncSession,
        query: str,
        knowledge_base_ids: list[str],
        tenant_id: str,
        top_k: int = 10,
    ) -> list[RetrievedChunk]:
        """
        Search document chunks using keyword matching.

        Uses PostgreSQL ILIKE for broad matching.
        Scores are based on keyword frequency (simple TF scoring).

        Args:
            db: Database session
            query: Search query string
            knowledge_base_ids: Filter to these KBs
            tenant_id: Tenant scope
            top_k: Number of results

        Returns:
            List of RetrievedChunk sorted by relevance
        """
        if not query.strip():
            return []

        # Split query into keywords
        keywords = [kw.strip().lower() for kw in query.split() if len(kw.strip()) >= 2]
        if not keywords:
            return []

        # Build query — match chunks containing any keyword
        stmt = (
            select(
                DocumentChunk,
                Document.name.label("document_name"),
            )
            .join(Document, DocumentChunk.document_id == Document.id)
            .where(
                DocumentChunk.tenant_id == tenant_id,
                DocumentChunk.knowledge_base_id.in_(knowledge_base_ids),
            )
        )

        # Add keyword conditions (OR logic — match any keyword)
        keyword_conditions = []
        for kw in keywords:
            keyword_conditions.append(
                DocumentChunk.content.ilike(f"%{kw}%")
            )

        if keyword_conditions:
            from sqlalchemy import or_
            stmt = stmt.where(or_(*keyword_conditions))

        stmt = stmt.limit(top_k * 2)  # Fetch extra for scoring

        try:
            result = await db.execute(stmt)
            rows = result.all()
        except Exception as e:
            logger.error(f"Keyword search failed: {e}")
            return []

        # Score by keyword match count
        scored_chunks = []
        for row in rows:
            chunk = row[0]
            doc_name = row[1]
            content_lower = chunk.content.lower()

            # Simple TF score: count keyword occurrences
            match_count = sum(
                content_lower.count(kw) for kw in keywords
            )
            # Normalize by content length
            score = match_count / max(len(content_lower.split()), 1)

            scored_chunks.append(RetrievedChunk(
                chunk_id=str(chunk.id),
                document_id=str(chunk.document_id),
                knowledge_base_id=str(chunk.knowledge_base_id),
                content=chunk.content,
                score=score,
                chunk_index=chunk.chunk_index,
                token_count=chunk.token_count,
                document_name=doc_name,
                source="keyword",
            ))

        # Sort by score descending and take top_k
        scored_chunks.sort(key=lambda c: c.score, reverse=True)
        results = scored_chunks[:top_k]

        logger.info(f"Keyword search: {len(results)} results for '{query[:50]}'")
        return results
