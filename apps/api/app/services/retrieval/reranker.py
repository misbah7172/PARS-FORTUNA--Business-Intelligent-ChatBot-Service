"""Neural and Heuristic Reranker for Hybrid RAG Pipeline.

Supports:
  1. Local Cross-Scorer (fast, zero-dependency token proximity, phrase density & BM25-semantic hybrid)
  2. Cohere Rerank API (rerank-v3.5 / rerank-english-v3.0 via HTTP client) with automatic fallback
"""

from __future__ import annotations
import re
import math
import logging
from typing import Optional, List
import httpx

from app.services.retrieval.vector_retriever import RetrievedChunk

logger = logging.getLogger("pars_fortuna.reranker")


class LocalCrossScorer:
    """High-performance cross-scoring reranker without external ML dependencies.
    
    Evaluates:
      - Exact phrase matches (highest weight)
      - Query term coverage (fraction of unique non-stopword query tokens present)
      - Term density and proximity within the chunk text
      - Original retriever confidence score
    """

    STOPWORDS = {
        "a", "an", "the", "in", "on", "at", "to", "for", "of", "and", "or", "is",
        "are", "was", "were", "be", "this", "that", "it", "with", "as", "by", "from"
    }

    def score(self, query: str, chunk: RetrievedChunk) -> float:
        content_lower = chunk.content.lower()
        query_lower = query.lower().strip()

        if not query_lower or not content_lower:
            return float(chunk.score)

        # 1. Exact query match / substring bonus
        exact_bonus = 0.0
        if query_lower in content_lower:
            exact_bonus = 0.40

        # 2. Tokenize non-stopword query terms
        raw_tokens = re.findall(r"\w+", query_lower)
        query_tokens = [t for t in raw_tokens if t not in self.STOPWORDS and len(t) > 1]
        if not query_tokens:
            query_tokens = raw_tokens or [query_lower]

        # 3. Term coverage (how many query words appear in chunk)
        matched_tokens = sum(1 for t in query_tokens if t in content_lower)
        coverage_score = matched_tokens / max(len(query_tokens), 1)

        # 4. Proximity / Density heuristic
        # If multiple query terms appear within a 200-character window
        proximity_score = 0.0
        if len(query_tokens) > 1 and matched_tokens > 1:
            first_idx = min((content_lower.find(t) for t in query_tokens if t in content_lower), default=-1)
            last_idx = max((content_lower.find(t) for t in query_tokens if t in content_lower), default=-1)
            if first_idx >= 0 and last_idx >= first_idx:
                span = last_idx - first_idx
                # Tighter span means higher proximity score
                proximity_score = max(0.0, 0.20 * (1.0 - min(span / 300.0, 1.0)))

        # 5. Base retriever score normalization (capped between 0 and 1)
        base_score = max(0.0, min(float(chunk.score or 0.5), 1.0)) * 0.25

        total_score = (
            base_score +
            (coverage_score * 0.35) +
            exact_bonus +
            proximity_score
        )
        return min(round(total_score, 4), 1.0)

    def rerank(self, query: str, chunks: List[RetrievedChunk], top_n: int = 5) -> List[RetrievedChunk]:
        if not chunks:
            return []

        scored_chunks: List[tuple[float, RetrievedChunk]] = []
        for c in chunks:
            relevance = self.score(query, c)
            # Create a shallow copy with updated score and source
            updated_chunk = RetrievedChunk(
                chunk_id=c.chunk_id,
                document_id=c.document_id,
                knowledge_base_id=c.knowledge_base_id,
                content=c.content,
                score=relevance,
                chunk_index=c.chunk_index,
                token_count=c.token_count,
                document_name=c.document_name,
                source=f"{c.source}+reranked",
                metadata=dict(c.metadata or {}),
            )
            scored_chunks.append((relevance, updated_chunk))

        # Sort descending by rerank score
        scored_chunks.sort(key=lambda x: x[0], reverse=True)
        return [c for _, c in scored_chunks[:top_n]]


class RerankerService:
    """Unified Reranking orchestrator supporting Local and Cloud (Cohere) rerankers."""

    def __init__(self):
        self.local_scorer = LocalCrossScorer()

    async def rerank(
        self,
        query: str,
        chunks: List[RetrievedChunk],
        top_n: int = 5,
        provider: str = "local",
        api_key: Optional[str] = None,
        model: str = "rerank-v3.5",
    ) -> List[RetrievedChunk]:
        """Rerank retrieved candidate chunks using the chosen provider with fallback."""
        if not chunks:
            return []

        if len(chunks) <= 1:
            return chunks[:top_n]

        provider_clean = (provider or "local").lower().strip()

        if provider_clean == "cohere" and api_key and api_key.strip():
            try:
                return await self._rerank_cohere(query, chunks, top_n, api_key.strip(), model)
            except Exception as e:
                logger.warning(f"Cohere reranking failed ({e}), falling back to local cross-scorer.")

        # Default / fallback to local cross-scoring
        return self.local_scorer.rerank(query, chunks, top_n=top_n)

    async def _rerank_cohere(
        self,
        query: str,
        chunks: List[RetrievedChunk],
        top_n: int,
        api_key: str,
        model: str,
    ) -> List[RetrievedChunk]:
        """Invoke Cohere Rerank v2 API."""
        url = "https://api.cohere.com/v2/rerank"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        documents = [c.content for c in chunks]
        payload = {
            "model": model,
            "query": query,
            "documents": documents,
            "top_n": min(top_n, len(chunks)),
            "return_documents": False,
        }

        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code != 200:
                raise RuntimeError(f"Cohere API returned status {resp.status_code}: {resp.text}")
            data = resp.json()

        results = data.get("results", [])
        reranked: List[RetrievedChunk] = []
        for item in results:
            idx = item.get("index")
            rel_score = float(item.get("relevance_score", 0.0))
            if idx is not None and 0 <= idx < len(chunks):
                orig = chunks[idx]
                updated = RetrievedChunk(
                    chunk_id=orig.chunk_id,
                    document_id=orig.document_id,
                    knowledge_base_id=orig.knowledge_base_id,
                    content=orig.content,
                    score=rel_score,
                    chunk_index=orig.chunk_index,
                    token_count=orig.token_count,
                    document_name=orig.document_name,
                    source=f"{orig.source}+cohere",
                    metadata=dict(orig.metadata or {}),
                )
                reranked.append(updated)

        return reranked if reranked else chunks[:top_n]


# Global singleton instance
reranker_service = RerankerService()
