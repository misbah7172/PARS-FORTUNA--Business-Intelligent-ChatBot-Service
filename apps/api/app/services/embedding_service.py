"""Embedding service — orchestrates provider, cache, and Qdrant storage.

This is the high-level service that the rest of the application uses.
It handles:
  1. Cache lookup (skip computation if cached)
  2. Embedding computation (via provider)
  3. Cache storage (for future lookups)
  4. Qdrant upsert (store vectors with metadata)
"""

from __future__ import annotations
import uuid
import logging
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from qdrant_client import QdrantClient
from qdrant_client.models import (
    VectorParams,
    Distance,
    PointStruct,
    Filter,
    FieldCondition,
    MatchValue,
)
import redis.asyncio as aioredis

from app.domain.models import Document, DocumentChunk
from app.services.embedding_provider import EmbeddingProvider, get_embedding_provider
from app.services.embedding_cache import EmbeddingCache

logger = logging.getLogger(__name__)

COLLECTION_NAME = "document_chunks"


class EmbeddingService:
    """High-level embedding service with caching and vector storage."""

    def __init__(
        self,
        provider: EmbeddingProvider,
        qdrant: QdrantClient,
        cache: Optional[EmbeddingCache] = None,
    ):
        self.provider = provider
        self.qdrant = qdrant
        self.cache = cache

    async def ensure_collection(self) -> None:
        """Create Qdrant collection if it doesn't exist or if vector dimension changed."""
        collections = self.qdrant.get_collections().collections
        existing = [c.name for c in collections]

        need_create = False
        if COLLECTION_NAME in existing:
            try:
                info = self.qdrant.get_collection(COLLECTION_NAME)
                current_size = info.config.params.vectors.size
                if current_size != self.provider.dimension:
                    logger.info(
                        f"Recreating Qdrant collection '{COLLECTION_NAME}' (dimension changed from {current_size} to {self.provider.dimension})"
                    )
                    self.qdrant.delete_collection(COLLECTION_NAME)
                    need_create = True
            except Exception as e:
                logger.warning(f"Could not check collection {COLLECTION_NAME} dimension: {e}")
        else:
            need_create = True

        if need_create:
            self.qdrant.create_collection(
                collection_name=COLLECTION_NAME,
                vectors_config=VectorParams(
                    size=self.provider.dimension,
                    distance=Distance.COSINE,
                ),
            )
            # Create payload indices for filtered search
            self.qdrant.create_payload_index(
                collection_name=COLLECTION_NAME,
                field_name="tenant_id",
                field_schema="keyword",
            )
            self.qdrant.create_payload_index(
                collection_name=COLLECTION_NAME,
                field_name="knowledge_base_id",
                field_schema="keyword",
            )
            logger.info(
                f"Created Qdrant collection '{COLLECTION_NAME}' "
                f"(dim={self.provider.dimension}, distance=cosine)"
            )

    async def embed_texts(self, texts: list[str]) -> list[list[float]]:
        """
        Embed texts with cache support.
        Checks cache first, computes only for misses, then caches results.
        """
        if not texts:
            return []

        provider_name = self.provider.model_name

        # Check cache
        if self.cache:
            cached_results, miss_indices = await self.cache.get_batch(
                provider_name, provider_name, texts
            )

            if not miss_indices:
                logger.debug(f"All {len(texts)} embeddings served from cache")
                return cached_results  # type: ignore

            # Compute only misses
            miss_texts = [texts[i] for i in miss_indices]
            computed = await self.provider.embed(miss_texts)

            # Merge results
            for idx, embedding in zip(miss_indices, computed):
                cached_results[idx] = embedding

            # Cache new results
            await self.cache.put_batch(provider_name, provider_name, miss_texts, computed)

            logger.debug(
                f"Embeddings: {len(texts) - len(miss_indices)} cached, "
                f"{len(miss_indices)} computed"
            )
            return cached_results  # type: ignore
        else:
            # No cache, compute all
            return await self.provider.embed(texts)

    async def embed_and_store_chunks(
        self,
        db: AsyncSession,
        document_id: str,
        batch_size: int = 64,
    ) -> dict:
        """
        Embed all chunks of a document and upsert into Qdrant.

        Args:
            db: Database session
            document_id: Document ID to process
            batch_size: Number of chunks to embed per batch

        Returns:
            Summary dict with counts
        """
        # Load document and chunks
        doc_result = await db.execute(
            select(Document).where(Document.id == document_id)
        )
        doc = doc_result.scalar_one_or_none()
        if not doc:
            raise ValueError(f"Document {document_id} not found")

        chunk_result = await db.execute(
            select(DocumentChunk)
            .where(DocumentChunk.document_id == document_id)
            .order_by(DocumentChunk.chunk_index.asc())
        )
        chunks = chunk_result.scalars().all()

        if not chunks:
            raise ValueError(f"No chunks found for document {document_id}")

        # Ensure collection exists
        await self.ensure_collection()

        # Process in batches
        total_embedded = 0
        for i in range(0, len(chunks), batch_size):
            batch = chunks[i : i + batch_size]
            texts = [c.content for c in batch]

            # Embed
            embeddings = await self.embed_texts(texts)

            # Prepare Qdrant points
            points = []
            for chunk, embedding in zip(batch, embeddings):
                point = PointStruct(
                    id=str(chunk.id),
                    vector=embedding,
                    payload={
                        "chunk_id": str(chunk.id),
                        "document_id": str(chunk.document_id),
                        "knowledge_base_id": str(chunk.knowledge_base_id),
                        "tenant_id": str(chunk.tenant_id),
                        "chunk_index": chunk.chunk_index,
                        "content": chunk.content,
                        "token_count": chunk.token_count,
                        "document_name": doc.name,
                    },
                )
                points.append(point)

            # Upsert to Qdrant
            self.qdrant.upsert(
                collection_name=COLLECTION_NAME,
                points=points,
            )
            total_embedded += len(batch)

        logger.info(
            f"Embedded and stored {total_embedded} chunks for document '{doc.name}'"
        )

        return {
            "documentId": str(doc.id),
            "documentName": doc.name,
            "chunksEmbedded": total_embedded,
            "model": self.provider.model_name,
            "dimension": self.provider.dimension,
        }

    async def embed_query(self, query: str) -> list[float]:
        """Embed a single query text (with caching)."""
        results = await self.embed_texts([query])
        return results[0]

    async def delete_document_vectors(self, document_id: str) -> int:
        """Delete all vectors for a document from Qdrant."""
        try:
            self.qdrant.delete(
                collection_name=COLLECTION_NAME,
                points_selector=Filter(
                    must=[
                        FieldCondition(
                            key="document_id",
                            match=MatchValue(value=document_id),
                        )
                    ]
                ),
            )
            logger.info(f"Deleted vectors for document {document_id}")
            return 1
        except Exception as e:
            logger.warning(f"Failed to delete vectors: {e}")
            return 0

    async def get_collection_info(self) -> dict:
        """Get Qdrant collection info."""
        try:
            info = self.qdrant.get_collection(COLLECTION_NAME)
            return {
                "name": COLLECTION_NAME,
                "vectorsCount": info.vectors_count,
                "pointsCount": info.points_count,
                "dimension": self.provider.dimension,
                "model": self.provider.model_name,
                "status": str(info.status),
            }
        except Exception:
            return {
                "name": COLLECTION_NAME,
                "vectorsCount": 0,
                "pointsCount": 0,
                "dimension": self.provider.dimension,
                "model": self.provider.model_name,
                "status": "not_created",
            }

    @property
    def cache_stats(self) -> dict:
        """Get embedding cache statistics."""
        if self.cache:
            return self.cache.stats
        return {"hits": 0, "misses": 0, "total": 0, "hitRate": 0}
