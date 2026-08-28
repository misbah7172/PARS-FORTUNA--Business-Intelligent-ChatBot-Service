"""Chunking engine — split text into overlapping chunks using various strategies."""

from __future__ import annotations
import re
from dataclasses import dataclass, field


@dataclass
class Chunk:
    """A single text chunk with metadata."""
    index: int
    content: str
    token_count: int = 0
    metadata: dict = field(default_factory=dict)


def _estimate_tokens(text: str) -> int:
    """Fast token estimate (~4 chars per token for English)."""
    try:
        import tiktoken
        enc = tiktoken.get_encoding("cl100k_base")
        return len(enc.encode(text))
    except Exception:
        return max(1, len(text) // 4)


def chunk_recursive(
    text: str,
    chunk_size: int = 512,
    chunk_overlap: int = 50,
    separators: list[str] | None = None,
) -> list[Chunk]:
    """
    Recursively split text using a hierarchy of separators.
    Tries larger separators first (paragraphs → sentences → words → chars).
    """
    if separators is None:
        separators = ["\n\n", "\n", ". ", "! ", "? ", "; ", ", ", " ", ""]

    chunks: list[Chunk] = []

    def _split(text: str, seps: list[str]) -> list[str]:
        if not seps:
            return [text]
        sep = seps[0]
        if not sep:
            # Character-level split
            return [text[i:i + chunk_size] for i in range(0, len(text), chunk_size - chunk_overlap)]
        parts = text.split(sep)
        result = []
        current = ""
        for part in parts:
            candidate = current + sep + part if current else part
            if _estimate_tokens(candidate) <= chunk_size:
                current = candidate
            else:
                if current:
                    result.append(current)
                # If single part is too large, recurse with next separator
                if _estimate_tokens(part) > chunk_size:
                    result.extend(_split(part, seps[1:]))
                else:
                    current = part
        if current:
            result.append(current)
        return result

    raw_chunks = _split(text.strip(), separators)

    # Apply overlap
    for i, content in enumerate(raw_chunks):
        content = content.strip()
        if not content:
            continue
        # Prepend overlap from previous chunk
        if i > 0 and chunk_overlap > 0:
            prev = raw_chunks[i - 1].strip()
            overlap_text = prev[-chunk_overlap * 4:]  # ~chars for overlap tokens
            if overlap_text:
                content = overlap_text + " " + content

        chunks.append(Chunk(
            index=i,
            content=content,
            token_count=_estimate_tokens(content),
            metadata={"strategy": "recursive", "chunk_size": chunk_size},
        ))

    return chunks


def chunk_sentence(
    text: str,
    chunk_size: int = 512,
    chunk_overlap: int = 50,
) -> list[Chunk]:
    """
    Split text into sentence-based chunks.
    Groups sentences until chunk_size tokens is reached.
    """
    # Sentence splitting regex
    sentences = re.split(r'(?<=[.!?])\s+', text.strip())
    
    chunks: list[Chunk] = []
    current_sentences: list[str] = []
    current_tokens = 0

    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence:
            continue
        sent_tokens = _estimate_tokens(sentence)

        if current_tokens + sent_tokens > chunk_size and current_sentences:
            chunk_text = " ".join(current_sentences)
            chunks.append(Chunk(
                index=len(chunks),
                content=chunk_text,
                token_count=current_tokens,
                metadata={"strategy": "sentence", "sentence_count": len(current_sentences)},
            ))
            # Keep overlap sentences
            overlap_tokens = 0
            overlap_sents = []
            for s in reversed(current_sentences):
                overlap_tokens += _estimate_tokens(s)
                if overlap_tokens > chunk_overlap:
                    break
                overlap_sents.insert(0, s)
            current_sentences = overlap_sents
            current_tokens = sum(_estimate_tokens(s) for s in current_sentences)

        current_sentences.append(sentence)
        current_tokens += sent_tokens

    # Final chunk
    if current_sentences:
        chunk_text = " ".join(current_sentences)
        chunks.append(Chunk(
            index=len(chunks),
            content=chunk_text,
            token_count=_estimate_tokens(chunk_text),
            metadata={"strategy": "sentence", "sentence_count": len(current_sentences)},
        ))

    return chunks


# ── Dispatcher ──

STRATEGIES = {
    "recursive": chunk_recursive,
    "sentence": chunk_sentence,
}


def chunk_text(
    text: str,
    strategy: str = "recursive",
    chunk_size: int = 512,
    chunk_overlap: int = 50,
) -> list[Chunk]:
    """
    Chunk text using the specified strategy.
    
    Args:
        text: Source text to chunk
        strategy: 'recursive' or 'sentence'
        chunk_size: Target tokens per chunk
        chunk_overlap: Overlap tokens between chunks
        
    Returns:
        List of Chunk objects
    """
    chunker = STRATEGIES.get(strategy, chunk_recursive)
    return chunker(text, chunk_size=chunk_size, chunk_overlap=chunk_overlap)
