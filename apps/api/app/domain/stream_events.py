"""Standardized Stream Event Protocol for Server-Sent Events (SSE).

Defines structured event schemas emitted by the streaming RAG chat pipeline.
Ensures no sensitive credentials, internal keys, or raw prompts leak to the client.
"""

from __future__ import annotations
import json
from typing import Any, Dict, List, Literal, Optional, Union
from pydantic import BaseModel, Field


# ── Event Payload Schemas ──

class MessageStartEvent(BaseModel):
    type: Literal["message_start"] = "message_start"
    request_id: str
    conversation_id: str
    model: str
    timestamp: str


class RetrievalStartEvent(BaseModel):
    type: Literal["retrieval_start"] = "retrieval_start"
    request_id: str


class RetrievalCompleteEvent(BaseModel):
    type: Literal["retrieval_complete"] = "retrieval_complete"
    request_id: str
    chunks_found: int = 0
    strategy: str = "hybrid"


class SourceEvent(BaseModel):
    type: Literal["source"] = "source"
    request_id: str
    document_id: str
    title: str
    chunk_id: str
    score: float = 0.0


class GenerationStartEvent(BaseModel):
    type: Literal["generation_start"] = "generation_start"
    request_id: str
    model: str
    provider: str


class TokenEvent(BaseModel):
    type: Literal["token"] = "token"
    request_id: str
    content: str
    sequence: int = 0


class GenerationCompleteEvent(BaseModel):
    type: Literal["generation_complete"] = "generation_complete"
    request_id: str
    finish_reason: str = "stop"
    token_count: int = 0


class MessageEndEvent(BaseModel):
    type: Literal["message_end"] = "message_end"
    request_id: str
    message_id: str
    total_tokens: int = 0
    prompt_tokens: int = 0
    completion_tokens: int = 0
    latency_ms: float = 0.0
    ttft_ms: float = 0.0
    cache_hit: bool = False
    cache_level: Optional[str] = None  # 'exact' | 'semantic' | None


class ErrorEvent(BaseModel):
    type: Literal["error"] = "error"
    request_id: str
    code: str
    message: str


StreamEventPayload = Union[
    MessageStartEvent,
    RetrievalStartEvent,
    RetrievalCompleteEvent,
    SourceEvent,
    GenerationStartEvent,
    TokenEvent,
    GenerationCompleteEvent,
    MessageEndEvent,
    ErrorEvent,
]


def format_sse(event_type: str, data: Union[BaseModel, Dict[str, Any]]) -> str:
    """
    Format data as a standard Server-Sent Event frame.

    Output format:
      event: <event_type>
      data: <json_string>

    """
    if isinstance(data, BaseModel):
        payload_str = data.model_dump_json()
    else:
        payload_str = json.dumps(data)
    return f"event: {event_type}\ndata: {payload_str}\n\n"
