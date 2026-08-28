"""Concrete LLM provider implementations — OpenAI, Gemini, Anthropic, Ollama, Mock."""

from __future__ import annotations
import asyncio
import logging
from typing import AsyncIterator, List, Any

from app.services.llm.provider import (
    BaseLLMProvider,
    ChatMessage,
    LLMGenerationResponse,
    LLMStreamChunk,
)

logger = logging.getLogger(__name__)


# ── OpenAI Provider ──

class OpenAIProvider(BaseLLMProvider):
    """OpenAI chat completion provider (GPT-4o, GPT-4o-mini, etc.)."""

    def __init__(self, api_key: str):
        self._api_key = api_key

    @property
    def provider_name(self) -> str:
        return "openai"

    async def generate(
        self, messages: List[ChatMessage], model: str,
        temperature: float = 0.7, max_tokens: int = 1024, **kwargs: Any,
    ) -> LLMGenerationResponse:
        import httpx
        payload = {
            "model": model,
            "messages": [{"role": m.role, "content": m.content} for m in messages],
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        async with httpx.AsyncClient(timeout=120) as client:
            r = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {self._api_key}", "Content-Type": "application/json"},
                json=payload,
            )
            r.raise_for_status()
            data = r.json()
        choice = data["choices"][0]
        usage = data.get("usage", {})
        return LLMGenerationResponse(
            content=choice["message"]["content"],
            model=data.get("model", model),
            prompt_tokens=usage.get("prompt_tokens", 0),
            completion_tokens=usage.get("completion_tokens", 0),
            total_tokens=usage.get("total_tokens", 0),
            finish_reason=choice.get("finish_reason"),
        )

    async def stream(
        self, messages: List[ChatMessage], model: str,
        temperature: float = 0.7, max_tokens: int = 1024, **kwargs: Any,
    ) -> AsyncIterator[LLMStreamChunk]:
        import httpx
        payload = {
            "model": model, "stream": True,
            "messages": [{"role": m.role, "content": m.content} for m in messages],
            "temperature": temperature, "max_tokens": max_tokens,
        }
        async with httpx.AsyncClient(timeout=120) as client:
            async with client.stream(
                "POST", "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {self._api_key}", "Content-Type": "application/json"},
                json=payload,
            ) as response:
                async for line in response.aiter_lines():
                    if not line.startswith("data: "):
                        continue
                    data_str = line[6:]
                    if data_str.strip() == "[DONE]":
                        yield LLMStreamChunk(delta="", finish_reason="stop")
                        return
                    import json
                    data = json.loads(data_str)
                    delta = data["choices"][0].get("delta", {})
                    content = delta.get("content", "")
                    finish = data["choices"][0].get("finish_reason")
                    if content:
                        yield LLMStreamChunk(delta=content, finish_reason=finish)


# ── Gemini Provider ──

class GeminiProvider(BaseLLMProvider):
    """Google Gemini provider via generativelanguage API."""

    def __init__(self, api_key: str):
        self._api_key = api_key

    @property
    def provider_name(self) -> str:
        return "gemini"

    async def generate(
        self, messages: List[ChatMessage], model: str,
        temperature: float = 0.7, max_tokens: int = 1024, **kwargs: Any,
    ) -> LLMGenerationResponse:
        import httpx
        # Convert messages to Gemini format
        contents = []
        system_instruction = None
        for m in messages:
            if m.role == "system":
                system_instruction = m.content
            else:
                role = "user" if m.role == "user" else "model"
                contents.append({"role": role, "parts": [{"text": m.content}]})

        payload = {
            "contents": contents,
            "generationConfig": {"temperature": temperature, "maxOutputTokens": max_tokens},
        }
        if system_instruction:
            payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={self._api_key}"
        async with httpx.AsyncClient(timeout=120) as client:
            r = await client.post(url, json=payload)
            r.raise_for_status()
            data = r.json()

        text = data["candidates"][0]["content"]["parts"][0]["text"]
        usage = data.get("usageMetadata", {})
        return LLMGenerationResponse(
            content=text, model=model,
            prompt_tokens=usage.get("promptTokenCount", 0),
            completion_tokens=usage.get("candidatesTokenCount", 0),
            total_tokens=usage.get("totalTokenCount", 0),
        )

    async def stream(
        self, messages: List[ChatMessage], model: str,
        temperature: float = 0.7, max_tokens: int = 1024, **kwargs: Any,
    ) -> AsyncIterator[LLMStreamChunk]:
        import httpx, json
        contents = []
        system_instruction = None
        for m in messages:
            if m.role == "system":
                system_instruction = m.content
            else:
                role = "user" if m.role == "user" else "model"
                contents.append({"role": role, "parts": [{"text": m.content}]})

        payload = {
            "contents": contents,
            "generationConfig": {"temperature": temperature, "maxOutputTokens": max_tokens},
        }
        if system_instruction:
            payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:streamGenerateContent?alt=sse&key={self._api_key}"
        async with httpx.AsyncClient(timeout=120) as client:
            async with client.stream("POST", url, json=payload) as response:
                async for line in response.aiter_lines():
                    if not line.startswith("data: "):
                        continue
                    data = json.loads(line[6:])
                    parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
                    for part in parts:
                        if "text" in part:
                            yield LLMStreamChunk(delta=part["text"])
        yield LLMStreamChunk(delta="", finish_reason="stop")


# ── Anthropic Provider ──

class AnthropicProvider(BaseLLMProvider):
    """Anthropic Claude provider."""

    def __init__(self, api_key: str):
        self._api_key = api_key

    @property
    def provider_name(self) -> str:
        return "anthropic"

    async def generate(
        self, messages: List[ChatMessage], model: str,
        temperature: float = 0.7, max_tokens: int = 1024, **kwargs: Any,
    ) -> LLMGenerationResponse:
        import httpx
        system_text = ""
        api_msgs = []
        for m in messages:
            if m.role == "system":
                system_text = m.content
            else:
                api_msgs.append({"role": m.role, "content": m.content})

        payload = {
            "model": model, "max_tokens": max_tokens,
            "temperature": temperature, "messages": api_msgs,
        }
        if system_text:
            payload["system"] = system_text

        async with httpx.AsyncClient(timeout=120) as client:
            r = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": self._api_key,
                    "anthropic-version": "2023-06-01",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            r.raise_for_status()
            data = r.json()

        content = data["content"][0]["text"]
        usage = data.get("usage", {})
        return LLMGenerationResponse(
            content=content, model=data.get("model", model),
            prompt_tokens=usage.get("input_tokens", 0),
            completion_tokens=usage.get("output_tokens", 0),
            total_tokens=usage.get("input_tokens", 0) + usage.get("output_tokens", 0),
            finish_reason=data.get("stop_reason"),
        )

    async def stream(
        self, messages: List[ChatMessage], model: str,
        temperature: float = 0.7, max_tokens: int = 1024, **kwargs: Any,
    ) -> AsyncIterator[LLMStreamChunk]:
        import httpx, json
        system_text = ""
        api_msgs = []
        for m in messages:
            if m.role == "system":
                system_text = m.content
            else:
                api_msgs.append({"role": m.role, "content": m.content})

        payload = {
            "model": model, "max_tokens": max_tokens, "stream": True,
            "temperature": temperature, "messages": api_msgs,
        }
        if system_text:
            payload["system"] = system_text

        async with httpx.AsyncClient(timeout=120) as client:
            async with client.stream(
                "POST", "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": self._api_key,
                    "anthropic-version": "2023-06-01",
                    "Content-Type": "application/json",
                },
                json=payload,
            ) as response:
                async for line in response.aiter_lines():
                    if not line.startswith("data: "):
                        continue
                    data = json.loads(line[6:])
                    if data["type"] == "content_block_delta":
                        yield LLMStreamChunk(delta=data["delta"].get("text", ""))
                    elif data["type"] == "message_stop":
                        yield LLMStreamChunk(delta="", finish_reason="stop")
                        return


# ── Ollama Provider (Local) ──

class OllamaProvider(BaseLLMProvider):
    """Ollama local model provider."""

    def __init__(self, base_url: str = "http://localhost:11434"):
        self._base_url = base_url.rstrip("/")

    @property
    def provider_name(self) -> str:
        return "ollama"

    async def generate(
        self, messages: List[ChatMessage], model: str,
        temperature: float = 0.7, max_tokens: int = 1024, **kwargs: Any,
    ) -> LLMGenerationResponse:
        import httpx
        async with httpx.AsyncClient(timeout=300) as client:
            r = await client.post(
                f"{self._base_url}/api/chat",
                json={
                    "model": model, "stream": False,
                    "messages": [{"role": m.role, "content": m.content} for m in messages],
                    "options": {"temperature": temperature, "num_predict": max_tokens},
                },
            )
            r.raise_for_status()
            data = r.json()
        return LLMGenerationResponse(
            content=data["message"]["content"], model=model,
            prompt_tokens=data.get("prompt_eval_count", 0),
            completion_tokens=data.get("eval_count", 0),
            total_tokens=data.get("prompt_eval_count", 0) + data.get("eval_count", 0),
        )

    async def stream(
        self, messages: List[ChatMessage], model: str,
        temperature: float = 0.7, max_tokens: int = 1024, **kwargs: Any,
    ) -> AsyncIterator[LLMStreamChunk]:
        import httpx, json
        async with httpx.AsyncClient(timeout=300) as client:
            async with client.stream(
                "POST", f"{self._base_url}/api/chat",
                json={
                    "model": model, "stream": True,
                    "messages": [{"role": m.role, "content": m.content} for m in messages],
                    "options": {"temperature": temperature, "num_predict": max_tokens},
                },
            ) as response:
                async for line in response.aiter_lines():
                    if not line.strip():
                        continue
                    data = json.loads(line)
                    content = data.get("message", {}).get("content", "")
                    if content:
                        yield LLMStreamChunk(delta=content)
                    if data.get("done"):
                        yield LLMStreamChunk(delta="", finish_reason="stop")
                        return


# ── Mock Provider (Testing) ──

class MockLLMProvider(BaseLLMProvider):
    """Mock provider for testing without API keys."""

    @property
    def provider_name(self) -> str:
        return "mock"

    async def generate(
        self, messages: List[ChatMessage], model: str,
        temperature: float = 0.7, max_tokens: int = 1024, **kwargs: Any,
    ) -> LLMGenerationResponse:
        user_msg = next((m.content for m in reversed(messages) if m.role == "user"), "")
        response = (
            f"This is a mock response from PARS FORTUNA. "
            f"Your query was: '{user_msg[:100]}'. "
            f"In production, this would be answered by {model} using RAG context."
        )
        return LLMGenerationResponse(
            content=response, model="mock",
            prompt_tokens=len(user_msg) // 4,
            completion_tokens=len(response) // 4,
            total_tokens=(len(user_msg) + len(response)) // 4,
        )

    async def stream(
        self, messages: List[ChatMessage], model: str,
        temperature: float = 0.7, max_tokens: int = 1024, **kwargs: Any,
    ) -> AsyncIterator[LLMStreamChunk]:
        response = await self.generate(messages, model, temperature, max_tokens)
        words = response.content.split()
        for i, word in enumerate(words):
            yield LLMStreamChunk(delta=word + " ")
            await asyncio.sleep(0.03)  # Simulate token latency
        yield LLMStreamChunk(delta="", finish_reason="stop")


# ── Factory ──

def get_llm_provider(
    provider: str = "mock",
    api_key: str = "",
    ollama_url: str = "http://localhost:11434",
) -> BaseLLMProvider:
    """Create an LLM provider by name."""
    if provider == "openai":
        if not api_key:
            raise ValueError("OpenAI API key required")
        return OpenAIProvider(api_key=api_key)
    elif provider == "gemini":
        if not api_key:
            raise ValueError("Gemini API key required")
        return GeminiProvider(api_key=api_key)
    elif provider == "anthropic":
        if not api_key:
            raise ValueError("Anthropic API key required")
        return AnthropicProvider(api_key=api_key)
    elif provider == "ollama":
        return OllamaProvider(base_url=ollama_url)
    else:
        logger.warning("Using mock LLM provider")
        return MockLLMProvider()
