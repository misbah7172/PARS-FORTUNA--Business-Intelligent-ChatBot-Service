"""Evaluation API — datasets, runs, metrics, and comparison."""

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.api.v1.constants import DEFAULT_TENANT_UUID
from app.services import evaluation_service

router = APIRouter(prefix="/evaluations", tags=["evaluations"])


# ── Schemas ──

class DatasetQuestion(BaseModel):
    question: str
    expectedAnswer: str = ""
    expectedChunkIds: list[str] = []


class CreateDatasetRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: str = ""
    questions: list[DatasetQuestion] = Field(..., min_length=1)


class CreateRunRequest(BaseModel):
    datasetId: str
    chatbotId: str
    configVersion: int = 1


class CompareRequest(BaseModel):
    runIds: list[str] = Field(..., min_length=2, max_length=10)


# ── Dataset Endpoints ──

@router.post("/datasets")
async def create_dataset(
    request: CreateDatasetRequest,
    db: AsyncSession = Depends(get_db),
):
    """Create a new evaluation dataset with ground-truth Q&A pairs."""
    result = await evaluation_service.create_dataset(
        db=db,
        tenant_id=str(DEFAULT_TENANT_UUID),
        name=request.name,
        description=request.description,
        questions=[q.model_dump() for q in request.questions],
    )
    await db.commit()
    return result


@router.get("/datasets")
async def list_datasets(db: AsyncSession = Depends(get_db)):
    """List all evaluation datasets."""
    return await evaluation_service.list_datasets(db, str(DEFAULT_TENANT_UUID))


@router.get("/datasets/{dataset_id}")
async def get_dataset(
    dataset_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get a dataset with its questions."""
    result = await evaluation_service.get_dataset(db, dataset_id)
    if not result:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return result


@router.delete("/datasets/{dataset_id}")
async def delete_dataset(
    dataset_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Delete an evaluation dataset."""
    try:
        await evaluation_service.delete_dataset(db, dataset_id)
        await db.commit()
        return {"status": "deleted"}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


# ── Run Endpoints ──

@router.post("/runs")
async def create_run(
    request: CreateRunRequest,
    db: AsyncSession = Depends(get_db),
):
    """Create a new evaluation run (pending state). Execute separately."""
    result = await evaluation_service.create_run(
        db=db,
        tenant_id=str(DEFAULT_TENANT_UUID),
        dataset_id=request.datasetId,
        chatbot_id=request.chatbotId,
        config_version=request.configVersion,
    )
    await db.commit()
    return result


@router.get("/runs")
async def list_runs(
    chatbot_id: str = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List evaluation runs, optionally filtered by chatbot."""
    return await evaluation_service.list_runs(
        db, str(DEFAULT_TENANT_UUID), chatbot_id,
    )


@router.get("/runs/{run_id}")
async def get_run(
    run_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get an evaluation run with its metrics."""
    result = await evaluation_service.get_run(db, run_id)
    if not result:
        raise HTTPException(status_code=404, detail="Run not found")
    return result


# ── Comparison Endpoint ──

@router.post("/compare")
async def compare_runs(
    request: CompareRequest,
    db: AsyncSession = Depends(get_db),
):
    """Compare metrics across multiple evaluation runs for side-by-side analysis."""
    results = await evaluation_service.compare_runs(db, request.runIds)
    if len(results) < 2:
        raise HTTPException(status_code=400, detail="Need at least 2 valid runs to compare")
    return {"runs": results}


# ── Metrics Info ──

@router.get("/metrics/info")
async def get_metrics_info():
    """Get information about available metrics and their descriptions."""
    return {
        "retrieval": {
            "recall@1": "Fraction of relevant docs in top-1 result",
            "recall@5": "Fraction of relevant docs in top-5 results",
            "recall@10": "Fraction of relevant docs in top-10 results",
            "mrr": "Mean Reciprocal Rank — 1/rank of first relevant result",
            "ndcg@5": "Normalized DCG at 5 — relevance-weighted ranking quality",
            "ndcg@10": "Normalized DCG at 10",
        },
        "generation": {
            "faithfulness": "Fraction of answer sentences grounded in context",
            "answerRelevance": "Question-answer word overlap (semantic relevance)",
            "citationAccuracy": "Fraction of citations referencing valid sources",
        },
        "system": {
            "avgLatency": "Average response latency (seconds)",
            "p50Latency": "Median latency",
            "p95Latency": "95th percentile latency",
            "totalTokens": "Total tokens consumed",
            "avgTokensPerQuery": "Average tokens per query",
        },
    }
