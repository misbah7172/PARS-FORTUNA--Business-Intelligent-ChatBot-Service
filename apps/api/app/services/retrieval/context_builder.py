"""Context builder — deduplicate, rank, format, and budget retrieved chunks for LLM context."""

from __future__ import annotations
import logging
from dataclasses import dataclass

from app.services.retrieval.vector_retriever import RetrievedChunk

logger = logging.getLogger(__name__)


@dataclass
class Citation:
    """A citation reference for a retrieved chunk."""
    id: str
    document_name: str
    chunk_index: int
    score: float


@dataclass
class BuiltContext:
    """The assembled context ready for LLM injection."""
    text: str
    chunks: list[RetrievedChunk]
    citations: list[Citation]
    total_tokens: int
    chunks_used: int
    chunks_dropped: int

    @property
    def token_count(self) -> int:
        return self.total_tokens


def build_context(
    chunks: list[RetrievedChunk],
    max_tokens: int = 4096,
    max_chunks: int = 10,
    include_metadata: bool = True,
) -> BuiltContext:
    """
    Build LLM context from retrieved chunks.

    Steps:
      1. Deduplicate by chunk_id
      2. Sort by score descending
      3. Apply token budget
      4. Format with citation markers
      5. Generate citation list

    Args:
        chunks: Retrieved chunks (may contain duplicates from hybrid search)
        max_tokens: Token budget for context
        max_chunks: Maximum number of chunks to include
        include_metadata: Include source document info in context

    Returns:
        BuiltContext with formatted text and citations
    """
    # 1. Deduplicate
    seen = set()
    unique_chunks = []
    for chunk in chunks:
        if chunk.chunk_id not in seen:
            seen.add(chunk.chunk_id)
            unique_chunks.append(chunk)

    # 2. Sort by score
    unique_chunks.sort(key=lambda c: c.score, reverse=True)

    # 3. Apply token budget and max chunks
    selected = []
    total_tokens = 0
    dropped = 0

    for chunk in unique_chunks:
        if len(selected) >= max_chunks:
            dropped += len(unique_chunks) - len(selected) - dropped
            break

        chunk_tokens = chunk.token_count or (len(chunk.content) // 4)
        if total_tokens + chunk_tokens > max_tokens:
            dropped += 1
            continue

        selected.append(chunk)
        total_tokens += chunk_tokens

    # 4. Format context with citation markers
    context_parts = []
    citations = []

    for i, chunk in enumerate(selected):
        citation_id = f"[{i + 1}]"
        citations.append(Citation(
            id=citation_id,
            document_name=chunk.document_name,
            chunk_index=chunk.chunk_index,
            score=round(chunk.score, 4),
        ))

        if include_metadata:
            header = f"{citation_id} Source: {chunk.document_name}"
            context_parts.append(f"{header}\n{chunk.content}")
        else:
            context_parts.append(f"{citation_id} {chunk.content}")

    context_text = "\n\n---\n\n".join(context_parts)

    logger.info(
        f"Context built: {len(selected)} chunks, {total_tokens} tokens, "
        f"{dropped} dropped"
    )

    return BuiltContext(
        text=context_text,
        chunks=selected,
        citations=citations,
        total_tokens=total_tokens,
        chunks_used=len(selected),
        chunks_dropped=dropped,
    )
