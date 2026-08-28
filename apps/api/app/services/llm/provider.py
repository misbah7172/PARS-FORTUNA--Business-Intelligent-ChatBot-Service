"""LLM Provider abstraction and schema definitions.

Defines standard interface for all LLM providers (OpenAI, Gemini, Anthropic, Ollama, Mock).
Supports both direct generation and async token-by-token streaming.
"""

from __future__ import annotations
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import AsyncIterator, Optional, List, Dict, Any


@dataclass
class ChatMessage:
    """Standard message representation across all LLM providers."""
    role: str  # "system", "user", "assistant"
    content: str


@dataclass
class LLMGenerationResponse:
    """Non-streaming generation response."""
    content: str
    model: str
    prompt_tokens: int = 0
    completion_tokens: int = 0
    total_tokens: int = 0
    finish_reason: Optional[str] = "stop"


@dataclass
class LLMStreamChunk:
    """A single token delta during streaming."""
    delta: str
    finish_reason: Optional[str] = None


class BaseLLMProvider(ABC):
    """Abstract interface for LLM integrations."""

    @property
    @abstractmethod
    def provider_name(self) -> str:
        """Provider identifier (e.g. 'openai', 'gemini', 'anthropic', 'ollama', 'mock')."""
        ...

    @abstractmethod
    async def generate(
        self,
        messages: List[ChatMessage],
        model: str,
        temperature: float = 0.7,
        max_tokens: int = 1024,
        **kwargs: Any,
    ) -> LLMGenerationResponse:
        """Generate full completion non-streaming."""
        ...

    @abstractmethod
    async def stream(
        self,
        messages: List[ChatMessage],
        model: str,
        temperature: float = 0.7,
        max_tokens: int = 1024,
        **kwargs: Any,
    ) -> AsyncIterator[LLMStreamChunk]:
        """Stream completion tokens as an async generator."""
        ...
