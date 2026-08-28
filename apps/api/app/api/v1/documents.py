"""Document upload, processing, and management endpoints."""

from uuid import UUID
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.services.document_service import (
    upload_document,
    process_document,
    list_documents,
    get_document,
    delete_document,
    get_document_chunks,
)

router = APIRouter(prefix="/documents", tags=["documents"])


def _get_minio_client():
    """Get MinIO client instance."""
    from app.config import settings
    from minio import Minio
    return Minio(
        settings.minio_endpoint,
        access_key=settings.minio_access_key,
        secret_key=settings.minio_secret_key,
        secure=False,
    )


@router.post("/upload", status_code=201)
async def upload_doc(
    knowledge_base_id: str = Form(...),
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload a document to a knowledge base.
    
    Supported formats: PDF, DOCX, TXT, Markdown, HTML, CSV.
    Max size: 50MB.
    """
    try:
        content = await file.read()
        minio_client = _get_minio_client()
        result = await upload_document(
            db=db,
            minio_client=minio_client,
            knowledge_base_id=knowledge_base_id,
            filename=file.filename or "unnamed",
            content=content,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/{document_id}/process")
async def process_doc(
    document_id: UUID,
    strategy: str = Query("recursive", pattern="^(recursive|sentence)$"),
    chunk_size: int = Query(512, ge=64, le=4096),
    chunk_overlap: int = Query(50, ge=0, le=500),
    db: AsyncSession = Depends(get_db),
):
    """
    Process an uploaded document: parse → chunk → store.
    
    Uses the knowledge base's chunking settings by default,
    or override with query params.
    """
    try:
        minio_client = _get_minio_client()
        result = await process_document(
            db=db,
            minio_client=minio_client,
            document_id=str(document_id),
            chunking_strategy=strategy,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")


@router.post("/upload-and-process", status_code=201)
async def upload_and_process(
    knowledge_base_id: str = Form(...),
    file: UploadFile = File(...),
    strategy: str = Form("recursive"),
    chunk_size: int = Form(512),
    chunk_overlap: int = Form(50),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload AND immediately process a document in one call.
    Combines upload + process for convenience.
    """
    try:
        content = await file.read()
        minio_client = _get_minio_client()

        # Step 1: Upload
        upload_result = await upload_document(
            db=db,
            minio_client=minio_client,
            knowledge_base_id=knowledge_base_id,
            filename=file.filename or "unnamed",
            content=content,
        )

        # Step 2: Process
        process_result = await process_document(
            db=db,
            minio_client=minio_client,
            document_id=upload_result["id"],
            chunking_strategy=strategy,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
        )

        return {**upload_result, **process_result}

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {str(e)}")


@router.get("")
async def list_docs(
    knowledge_base_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    """List all documents in a knowledge base."""
    return await list_documents(db, knowledge_base_id)


@router.get("/{document_id}")
async def get_doc(
    document_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Get a single document by ID."""
    doc = await get_document(db, str(document_id))
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc


@router.delete("/{document_id}", status_code=204)
async def delete_doc(
    document_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    """Delete a document (cascades: chunks + MinIO object)."""
    try:
        minio_client = _get_minio_client()
        await delete_document(db, minio_client, str(document_id))
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/{document_id}/chunks")
async def get_chunks(
    document_id: UUID,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    """Get chunks for a document with pagination."""
    return await get_document_chunks(db, str(document_id), limit=limit, offset=offset)
