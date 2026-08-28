"""Document ingestion service — orchestrates upload → store → parse → chunk → persist."""

from __future__ import annotations
import uuid
import io
import logging
from datetime import datetime
from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from minio import Minio

from app.domain.models import Document, DocumentChunk, KnowledgeBase
from app.api.v1.constants import DEFAULT_TENANT_UUID
from app.services.loaders import parse_document
from app.services.chunking import chunk_text

logger = logging.getLogger(__name__)

# File extension → type mapping
EXTENSION_MAP = {
    ".pdf": "pdf",
    ".docx": "docx",
    ".doc": "docx",
    ".txt": "txt",
    ".md": "md",
    ".markdown": "md",
    ".html": "html",
    ".htm": "html",
    ".csv": "csv",
}

ALLOWED_EXTENSIONS = set(EXTENSION_MAP.keys())
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB


def get_file_type(filename: str) -> str:
    """Extract and validate file type from filename."""
    import os
    _, ext = os.path.splitext(filename.lower())
    if ext not in EXTENSION_MAP:
        raise ValueError(
            f"Unsupported file extension: {ext}. "
            f"Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
        )
    return EXTENSION_MAP[ext]


async def upload_document(
    db: AsyncSession,
    minio_client: Minio,
    knowledge_base_id: str,
    filename: str,
    content: bytes,
    bucket: str = "rag-documents",
) -> dict:
    """
    Upload a document: store in MinIO, create DB record.
    
    Returns:
        Document metadata dict
    """
    # Validate KB exists
    kb_result = await db.execute(
        select(KnowledgeBase).where(KnowledgeBase.id == knowledge_base_id)
    )
    kb = kb_result.scalar_one_or_none()
    if not kb:
        raise ValueError(f"Knowledge base {knowledge_base_id} not found")

    # Validate file
    file_type = get_file_type(filename)
    if len(content) > MAX_FILE_SIZE:
        raise ValueError(f"File too large: {len(content)} bytes (max {MAX_FILE_SIZE})")
    if len(content) == 0:
        raise ValueError("Empty file")

    doc_id = uuid.uuid4()
    tenant_id = str(kb.tenant_id)
    object_key = f"{tenant_id}/{knowledge_base_id}/{doc_id}/{filename}"

    # Store in MinIO
    try:
        # Ensure bucket exists
        if not minio_client.bucket_exists(bucket):
            minio_client.make_bucket(bucket)

        minio_client.put_object(
            bucket,
            object_key,
            io.BytesIO(content),
            length=len(content),
            content_type=_content_type(file_type),
        )
        logger.info(f"Stored {filename} in MinIO: {object_key}")
    except Exception as e:
        logger.error(f"MinIO upload failed: {e}")
        raise RuntimeError(f"Failed to store file in object storage: {e}")

    # Create DB record
    doc = Document(
        id=doc_id,
        knowledge_base_id=uuid.UUID(knowledge_base_id),
        tenant_id=kb.tenant_id,
        name=filename,
        type=file_type,
        size=len(content),
        status="uploaded",
        object_key=object_key,
    )
    db.add(doc)
    await db.flush()

    return {
        "id": str(doc.id),
        "knowledgeBaseId": str(doc.knowledge_base_id),
        "name": doc.name,
        "type": doc.type,
        "size": doc.size,
        "status": doc.status,
        "objectKey": doc.object_key,
        "uploadedAt": doc.uploaded_at.isoformat(),
    }


async def process_document(
    db: AsyncSession,
    minio_client: Minio,
    document_id: str,
    bucket: str = "rag-documents",
    chunking_strategy: str = "recursive",
    chunk_size: int = 512,
    chunk_overlap: int = 50,
) -> dict:
    """
    Process an uploaded document: download → parse → chunk → store chunks.
    
    This is the core ingestion pipeline.
    """
    # Load document record
    result = await db.execute(
        select(Document).where(Document.id == document_id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise ValueError(f"Document {document_id} not found")

    if doc.status not in ("uploaded", "failed"):
        raise ValueError(f"Document is in '{doc.status}' state, cannot reprocess")

    # Mark as processing
    doc.status = "processing"
    await db.flush()

    try:
        # Download from MinIO
        response = minio_client.get_object(bucket, doc.object_key)
        content = response.read()
        response.close()
        response.release_conn()

        # Parse to text
        text = parse_document(content, doc.type)
        if not text or not text.strip():
            raise ValueError("No text extracted from document")

        logger.info(f"Extracted {len(text)} chars from {doc.name}")

        # Chunk
        chunks = chunk_text(
            text,
            strategy=chunking_strategy,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
        )
        logger.info(f"Created {len(chunks)} chunks from {doc.name}")

        # Delete existing chunks (for reprocessing)
        from sqlalchemy import delete
        await db.execute(
            delete(DocumentChunk).where(DocumentChunk.document_id == doc.id)
        )

        # Store chunks in DB
        for chunk in chunks:
            db_chunk = DocumentChunk(
                id=uuid.uuid4(),
                document_id=doc.id,
                tenant_id=doc.tenant_id,
                knowledge_base_id=doc.knowledge_base_id,
                chunk_index=chunk.index,
                content=chunk.content,
                chunk_metadata=chunk.metadata,
                token_count=chunk.token_count,
            )
            db.add(db_chunk)

        # Update document status
        doc.status = "ready"
        doc.chunk_count = len(chunks)
        doc.processed_at = datetime.utcnow()
        doc.error_message = None

        # Update KB stats
        kb_result = await db.execute(
            select(KnowledgeBase).where(KnowledgeBase.id == doc.knowledge_base_id)
        )
        kb = kb_result.scalar_one_or_none()
        if kb:
            # Recount documents and chunks
            doc_count = await db.scalar(
                select(func.count(Document.id)).where(
                    Document.knowledge_base_id == kb.id,
                    Document.status == "ready",
                )
            )
            chunk_count = await db.scalar(
                select(func.count(DocumentChunk.id)).where(
                    DocumentChunk.knowledge_base_id == kb.id,
                )
            )
            kb.document_count = doc_count or 0
            kb.total_chunks = chunk_count or 0
            kb.status = "ready"

        await db.flush()

        return {
            "id": str(doc.id),
            "name": doc.name,
            "status": doc.status,
            "chunkCount": doc.chunk_count,
            "processedAt": doc.processed_at.isoformat() if doc.processed_at else None,
        }

    except Exception as e:
        logger.error(f"Processing failed for {doc.name}: {e}")
        doc.status = "failed"
        doc.error_message = str(e)[:1000]
        await db.flush()
        raise


async def list_documents(
    db: AsyncSession,
    knowledge_base_id: str,
) -> list[dict]:
    """List all documents in a knowledge base."""
    result = await db.execute(
        select(Document)
        .where(Document.knowledge_base_id == knowledge_base_id)
        .order_by(Document.uploaded_at.desc())
    )
    docs = result.scalars().all()
    return [
        {
            "id": str(d.id),
            "knowledgeBaseId": str(d.knowledge_base_id),
            "name": d.name,
            "type": d.type,
            "size": d.size,
            "status": d.status,
            "chunkCount": d.chunk_count,
            "errorMessage": d.error_message,
            "uploadedAt": d.uploaded_at.isoformat(),
            "processedAt": d.processed_at.isoformat() if d.processed_at else None,
        }
        for d in docs
    ]


async def get_document(db: AsyncSession, document_id: str) -> dict | None:
    """Get a single document by ID."""
    result = await db.execute(
        select(Document).where(Document.id == document_id)
    )
    d = result.scalar_one_or_none()
    if not d:
        return None
    return {
        "id": str(d.id),
        "knowledgeBaseId": str(d.knowledge_base_id),
        "name": d.name,
        "type": d.type,
        "size": d.size,
        "status": d.status,
        "chunkCount": d.chunk_count,
        "errorMessage": d.error_message,
        "uploadedAt": d.uploaded_at.isoformat(),
        "processedAt": d.processed_at.isoformat() if d.processed_at else None,
    }


async def delete_document(
    db: AsyncSession,
    minio_client: Minio,
    document_id: str,
    bucket: str = "rag-documents",
) -> None:
    """Delete a document: remove from DB (cascades chunks) and MinIO."""
    result = await db.execute(
        select(Document).where(Document.id == document_id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise ValueError(f"Document {document_id} not found")

    # Delete from MinIO
    if doc.object_key:
        try:
            minio_client.remove_object(bucket, doc.object_key)
        except Exception as e:
            logger.warning(f"MinIO delete failed (non-fatal): {e}")

    # Delete from DB (cascades to chunks)
    await db.delete(doc)
    await db.flush()

    # Update KB stats
    kb_result = await db.execute(
        select(KnowledgeBase).where(KnowledgeBase.id == doc.knowledge_base_id)
    )
    kb = kb_result.scalar_one_or_none()
    if kb:
        doc_count = await db.scalar(
            select(func.count(Document.id)).where(
                Document.knowledge_base_id == kb.id,
                Document.status == "ready",
            )
        )
        chunk_count = await db.scalar(
            select(func.count(DocumentChunk.id)).where(
                DocumentChunk.knowledge_base_id == kb.id,
            )
        )
        kb.document_count = doc_count or 0
        kb.total_chunks = chunk_count or 0
        await db.flush()


async def get_document_chunks(
    db: AsyncSession,
    document_id: str,
    limit: int = 50,
    offset: int = 0,
) -> list[dict]:
    """Get chunks for a document with pagination."""
    result = await db.execute(
        select(DocumentChunk)
        .where(DocumentChunk.document_id == document_id)
        .order_by(DocumentChunk.chunk_index.asc())
        .limit(limit)
        .offset(offset)
    )
    chunks = result.scalars().all()
    return [
        {
            "id": str(c.id),
            "documentId": str(c.document_id),
            "chunkIndex": c.chunk_index,
            "content": c.content[:200] + "..." if len(c.content) > 200 else c.content,
            "tokenCount": c.token_count,
            "metadata": c.chunk_metadata,
        }
        for c in chunks
    ]


def _content_type(file_type: str) -> str:
    """Map file type to MIME type."""
    return {
        "pdf": "application/pdf",
        "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "txt": "text/plain",
        "md": "text/markdown",
        "html": "text/html",
        "csv": "text/csv",
    }.get(file_type, "application/octet-stream")
