"""Embedding provider interface and implementations.

Supports:
  - Local: sentence-transformers (BGE-M3, all-MiniLM, etc.)
  - OpenAI: text-embedding-3-small/large
  - Stub: zero-vector for testing without GPU/API keys
"""

from __future__ import annotations
import hashlib
import json
import logging
from abc import ABC, abstractmethod
from typing import Optional

logger = logging.getLogger(__name__)


class EmbeddingProvider(ABC):
    """Abstract base class for embedding providers."""

    @property
    @abstractmethod
    def model_name(self) -> str:
        """Return the model identifier."""
        ...

    @property
    @abstractmethod
    def dimension(self) -> int:
        """Return the embedding dimension."""
        ...

    @abstractmethod
    async def embed(self, texts: list[str]) -> list[list[float]]:
        """
        Embed a batch of texts.

        Args:
            texts: List of strings to embed

        Returns:
            List of embedding vectors (each is a list of floats)
        """
        ...

    async def embed_single(self, text: str) -> list[float]:
        """Embed a single text. Convenience wrapper."""
        results = await self.embed([text])
        return results[0]

    def text_hash(self, text: str) -> str:
        """Generate a deterministic hash for cache key."""
        return hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]


# ── Local Embedding (sentence-transformers) ──


class LocalEmbeddingProvider(EmbeddingProvider):
    """
    Local embedding using sentence-transformers.
    Supports BGE-M3, all-MiniLM-L6-v2, etc.
    Auto-detects CUDA availability.
    """

    def __init__(
        self,
        model_id: str = "BAAI/bge-m3",
        device: Optional[str] = None,
        batch_size: int = 32,
    ):
        self._model_id = model_id
        self._batch_size = batch_size
        self._model = None
        self._dimension = 0

        # Auto-detect device
        if device is None:
            try:
                import torch
                self._device = "cuda" if torch.cuda.is_available() else "cpu"
            except ImportError:
                self._device = "cpu"
        else:
            self._device = device

        logger.info(f"LocalEmbeddingProvider: model={model_id}, device={self._device}")

    def _load_model(self):
        """Lazy-load model on first use."""
        if self._model is None:
            from sentence_transformers import SentenceTransformer
            self._model = SentenceTransformer(self._model_id, device=self._device)
            self._dimension = self._model.get_sentence_embedding_dimension()
            logger.info(
                f"Loaded {self._model_id}: dim={self._dimension}, device={self._device}"
            )

    @property
    def model_name(self) -> str:
        return self._model_id

    @property
    def dimension(self) -> int:
        if self._dimension == 0:
            self._load_model()
        return self._dimension

    async def embed(self, texts: list[str]) -> list[list[float]]:
        self._load_model()
        import asyncio

        # Run in thread pool to avoid blocking the event loop
        loop = asyncio.get_event_loop()
        embeddings = await loop.run_in_executor(
            None, self._embed_sync, texts
        )
        return embeddings

    def _embed_sync(self, texts: list[str]) -> list[list[float]]:
        """Synchronous embedding for thread pool execution."""
        embeddings = self._model.encode(
            texts,
            batch_size=self._batch_size,
            show_progress_bar=False,
            normalize_embeddings=True,
        )
        return embeddings.tolist()


# ── OpenAI Embedding ──


class OpenAIEmbeddingProvider(EmbeddingProvider):
    """OpenAI API embedding provider (text-embedding-3-small/large)."""

    DIMENSIONS = {
        "text-embedding-3-small": 1536,
        "text-embedding-3-large": 3072,
        "text-embedding-ada-002": 1536,
    }

    def __init__(
        self,
        api_key: str,
        model: str = "text-embedding-3-small",
        batch_size: int = 100,
    ):
        self._api_key = api_key
        self._model = model
        self._batch_size = batch_size
        self._dimension = self.DIMENSIONS.get(model, 1536)

    @property
    def model_name(self) -> str:
        return self._model

    @property
    def dimension(self) -> int:
        return self._dimension

    async def embed(self, texts: list[str]) -> list[list[float]]:
        import httpx

        all_embeddings = []
        for i in range(0, len(texts), self._batch_size):
            batch = texts[i : i + self._batch_size]
            async with httpx.AsyncClient(timeout=60) as client:
                response = await client.post(
                    "https://api.openai.com/v1/embeddings",
                    headers={
                        "Authorization": f"Bearer {self._api_key}",
                        "Content-Type": "application/json",
                    },
                    json={"model": self._model, "input": batch},
                )
                response.raise_for_status()
                data = response.json()
                batch_embeddings = [item["embedding"] for item in data["data"]]
                all_embeddings.extend(batch_embeddings)

        return all_embeddings


# ── Gemini Embedding (text-embedding-004) ──


class GeminiEmbeddingProvider(EmbeddingProvider):
    """
    Google Gemini embedding provider.
    Supports gemini-embedding-001, gemini-embedding-2, and text-embedding-004.
    768-dimensional embeddings via Google Generative Language REST API.
    """

    DIMENSIONS = {
        "gemini-embedding-001": 768,
        "gemini-embedding-2": 768,
        "text-embedding-004": 768,
        "embedding-001": 768,
    }

    def __init__(
        self,
        api_key: str,
        model: str = "gemini-embedding-001",
        batch_size: int = 64,
    ):
        self._api_key = api_key
        self._model = model.replace("models/", "")
        self._batch_size = min(batch_size, 100)  # Google allows up to 100 per batch
        self._dimension = self.DIMENSIONS.get(self._model, 768)

    @property
    def model_name(self) -> str:
        return self._model

    @property
    def dimension(self) -> int:
        return self._dimension

    async def embed(self, texts: list[str]) -> list[list[float]]:
        import httpx

        candidate_models = [self._model]
        # If model is text-embedding-004, ensure gemini-embedding-001 is a fallback
        if self._model not in ("gemini-embedding-001", "gemini-embedding-2"):
            candidate_models.append("gemini-embedding-001")

        for model_candidate in candidate_models:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_candidate}:batchEmbedContents?key={self._api_key}"
            all_embeddings = []
            success = True

            for i in range(0, len(texts), self._batch_size):
                batch = texts[i : i + self._batch_size]
                requests = [
                    {
                        "model": f"models/{model_candidate}",
                        "content": {"parts": [{"text": t}]},
                        "outputDimensionality": self._dimension,
                    }
                    for t in batch
                ]
                async with httpx.AsyncClient(timeout=60) as client:
                    response = await client.post(url, json={"requests": requests})
                    if response.status_code == 404 and model_candidate != candidate_models[-1]:
                        logger.warning(
                            f"Model {model_candidate} returned 404, falling back to {candidate_models[-1]}"
                        )
                        success = False
                        break
                    response.raise_for_status()
                    data = response.json()
                    for item in data.get("embeddings", []):
                        all_embeddings.append(item.get("values", []))

            if success:
                self._model = model_candidate
                return all_embeddings

        return all_embeddings


# ── Stub Embedding (for testing) ──


class StubEmbeddingProvider(EmbeddingProvider):
    """
    Zero-vector embedding for testing and development.
    No GPU or API key required.
    """

    def __init__(self, dimension: int = 1024):
        self._dimension = dimension

    @property
    def model_name(self) -> str:
        return "stub"

    @property
    def dimension(self) -> int:
        return self._dimension

    async def embed(self, texts: list[str]) -> list[list[float]]:
        return [[0.0] * self._dimension for _ in texts]


# ── Factory ──

_provider_instance: Optional[EmbeddingProvider] = None


def get_embedding_provider(
    provider: str = "gemini",
    model: str = "text-embedding-004",
    api_key: str = "",
    device: Optional[str] = None,
    dimension: int = 768,
    force_new: bool = False,
) -> EmbeddingProvider:
    """
    Factory to create or retrieve a cached embedding provider.

    Args:
        provider: 'gemini', 'local', 'openai', or 'stub'
        model: Model identifier
        api_key: API key (for Gemini or OpenAI)
        device: 'cpu', 'cuda', or None (auto-detect)
        dimension: Embedding dimension (for stub)
        force_new: If True, bypass singleton cache and create a fresh instance
    """
    global _provider_instance

    # When a specific API key is requested, always build a fresh provider
    # so per-chatbot keys are honoured instead of the global singleton.
    if not force_new and _provider_instance is not None:
        return _provider_instance

    if provider == "gemini":
        if not api_key:
            from app.config import settings
            api_key = getattr(settings, "google_api_key", "") or ""
        if not api_key:
            logger.warning("Google API key not found in env for Gemini embedding, falling back to stub")
            instance = StubEmbeddingProvider(dimension=dimension)
        else:
            instance = GeminiEmbeddingProvider(api_key=api_key, model=model)
    elif provider == "openai":
        if not api_key:
            from app.config import settings
            api_key = getattr(settings, "openai_api_key", "") or ""
        if not api_key:
            raise ValueError("OpenAI API key required for openai embedding provider")
        instance = OpenAIEmbeddingProvider(api_key=api_key, model=model)
    elif provider == "local":
        instance = LocalEmbeddingProvider(model_id=model, device=device)
    else:
        instance = StubEmbeddingProvider(dimension=dimension)
        logger.warning("Using stub embedding provider — embeddings will be zero vectors")

    if not force_new:
        _provider_instance = instance
    return instance


def reset_provider():
    """Reset cached provider (for testing)."""
    global _provider_instance
    _provider_instance = None
