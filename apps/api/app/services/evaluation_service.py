"""Evaluation service — run datasets against chatbot configs and compute metrics.

Metrics computed:
  Retrieval: recall@k, MRR, NDCG
  Generation: faithfulness (basic), answer relevance, citation accuracy
  System: latency, token usage, cache hit rate
"""

from __future__ import annotations
import uuid
import time
import logging
from datetime import datetime
from typing import Optional

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.models import (
    EvaluationDataset, EvaluationRun, Chatbot, ChatbotConfig,
)

logger = logging.getLogger(__name__)


# ── Retrieval Metrics ──

def recall_at_k(retrieved_ids: list[str], relevant_ids: list[str], k: int) -> float:
    """Fraction of relevant documents found in top-k retrieved."""
    if not relevant_ids:
        return 0.0
    top_k = set(retrieved_ids[:k])
    hits = len(top_k & set(relevant_ids))
    return hits / len(relevant_ids)


def mrr(retrieved_ids: list[str], relevant_ids: list[str]) -> float:
    """Mean Reciprocal Rank — 1/rank of first relevant result."""
    relevant = set(relevant_ids)
    for i, rid in enumerate(retrieved_ids):
        if rid in relevant:
            return 1.0 / (i + 1)
    return 0.0


def ndcg_at_k(retrieved_ids: list[str], relevant_ids: list[str], k: int) -> float:
    """Normalized Discounted Cumulative Gain at k."""
    import math
    relevant = set(relevant_ids)

    # DCG
    dcg = 0.0
    for i, rid in enumerate(retrieved_ids[:k]):
        rel = 1.0 if rid in relevant else 0.0
        dcg += rel / math.log2(i + 2)

    # Ideal DCG
    ideal_rels = sorted([1.0] * min(len(relevant), k) + [0.0] * max(0, k - len(relevant)), reverse=True)
    idcg = sum(r / math.log2(i + 2) for i, r in enumerate(ideal_rels))

    return dcg / idcg if idcg > 0 else 0.0


def compute_retrieval_metrics(
    retrieved_chunk_ids: list[str],
    expected_chunk_ids: list[str],
) -> dict:
    """Compute all retrieval metrics for a single question."""
    return {
        "recall@1": round(recall_at_k(retrieved_chunk_ids, expected_chunk_ids, 1), 4),
        "recall@5": round(recall_at_k(retrieved_chunk_ids, expected_chunk_ids, 5), 4),
        "recall@10": round(recall_at_k(retrieved_chunk_ids, expected_chunk_ids, 10), 4),
        "mrr": round(mrr(retrieved_chunk_ids, expected_chunk_ids), 4),
        "ndcg@5": round(ndcg_at_k(retrieved_chunk_ids, expected_chunk_ids, 5), 4),
        "ndcg@10": round(ndcg_at_k(retrieved_chunk_ids, expected_chunk_ids, 10), 4),
    }


# ── Generation Metrics ──

def faithfulness_score(answer: str, context: str) -> float:
    """
    Basic faithfulness: fraction of answer sentences grounded in context.
    A sentence is grounded if any significant word overlap exists.
    """
    import re
    if not answer or not context:
        return 0.0

    context_words = set(re.findall(r'\w+', context.lower()))
    sentences = re.split(r'[.!?]+', answer)
    sentences = [s.strip() for s in sentences if len(s.strip()) > 10]

    if not sentences:
        return 1.0

    grounded = 0
    for sent in sentences:
        sent_words = set(re.findall(r'\w+', sent.lower()))
        # Significant overlap: >40% of sentence words appear in context
        if sent_words and len(sent_words & context_words) / len(sent_words) > 0.4:
            grounded += 1

    return round(grounded / len(sentences), 4)


def answer_relevance_score(answer: str, question: str) -> float:
    """
    Basic relevance: word overlap between question and answer.
    Higher overlap suggests the answer addresses the question.
    """
    import re
    if not answer or not question:
        return 0.0

    q_words = set(re.findall(r'\w+', question.lower()))
    a_words = set(re.findall(r'\w+', answer.lower()))

    # Remove common stop words
    stop_words = {"the", "a", "an", "is", "are", "was", "were", "in", "on", "at",
                  "to", "for", "of", "and", "or", "but", "not", "it", "this", "that",
                  "with", "by", "from", "as", "what", "how", "why", "when", "where",
                  "which", "who", "do", "does", "did", "can", "could", "would", "should"}
    q_words -= stop_words
    a_words -= stop_words

    if not q_words:
        return 0.0

    overlap = len(q_words & a_words)
    return round(min(1.0, overlap / max(len(q_words), 1)), 4)


def citation_accuracy(answer: str, num_citations_available: int) -> float:
    """Check if the answer contains citation references."""
    import re
    citations_in_answer = re.findall(r'\[(\d+)\]', answer)
    if num_citations_available == 0:
        return 1.0 if not citations_in_answer else 0.5
    if not citations_in_answer:
        return 0.0
    valid = sum(1 for c in citations_in_answer if int(c) <= num_citations_available)
    return round(valid / len(citations_in_answer), 4)


def compute_generation_metrics(
    answer: str,
    question: str,
    context: str,
    num_citations: int,
) -> dict:
    """Compute all generation metrics for a single Q&A pair."""
    return {
        "faithfulness": faithfulness_score(answer, context),
        "answerRelevance": answer_relevance_score(answer, question),
        "citationAccuracy": citation_accuracy(answer, num_citations),
    }


# ── Evaluation Dataset CRUD ──

async def create_dataset(
    db: AsyncSession,
    tenant_id: str,
    name: str,
    description: str,
    questions: list[dict],
) -> dict:
    """
    Create an evaluation dataset.

    Each question: {"question": str, "expectedAnswer": str, "expectedChunkIds": [str]}
    """
    dataset = EvaluationDataset(
        id=uuid.uuid4(),
        tenant_id=uuid.UUID(tenant_id),
        name=name,
        description=description,
        questions=questions,
        question_count=len(questions),
    )
    db.add(dataset)
    await db.flush()

    return {
        "id": str(dataset.id),
        "name": dataset.name,
        "description": dataset.description,
        "questionCount": dataset.question_count,
        "createdAt": dataset.created_at.isoformat(),
    }


async def list_datasets(db: AsyncSession, tenant_id: str) -> list[dict]:
    """List all evaluation datasets for a tenant."""
    result = await db.execute(
        select(EvaluationDataset)
        .where(EvaluationDataset.tenant_id == tenant_id)
        .order_by(EvaluationDataset.created_at.desc())
    )
    datasets = result.scalars().all()
    return [
        {
            "id": str(d.id),
            "name": d.name,
            "description": d.description,
            "questionCount": d.question_count,
            "createdAt": d.created_at.isoformat(),
        }
        for d in datasets
    ]


async def get_dataset(db: AsyncSession, dataset_id: str) -> dict | None:
    """Get a dataset with its questions."""
    result = await db.execute(
        select(EvaluationDataset).where(EvaluationDataset.id == dataset_id)
    )
    d = result.scalar_one_or_none()
    if not d:
        return None
    return {
        "id": str(d.id),
        "name": d.name,
        "description": d.description,
        "questionCount": d.question_count,
        "questions": d.questions,
        "createdAt": d.created_at.isoformat(),
    }


async def delete_dataset(db: AsyncSession, dataset_id: str) -> None:
    """Delete an evaluation dataset."""
    result = await db.execute(
        select(EvaluationDataset).where(EvaluationDataset.id == dataset_id)
    )
    d = result.scalar_one_or_none()
    if not d:
        raise ValueError(f"Dataset {dataset_id} not found")
    await db.delete(d)
    await db.flush()


# ── Evaluation Run ──

async def create_run(
    db: AsyncSession,
    tenant_id: str,
    dataset_id: str,
    chatbot_id: str,
    config_version: int,
) -> dict:
    """Create a new evaluation run (pending state)."""
    run = EvaluationRun(
        id=uuid.uuid4(),
        tenant_id=uuid.UUID(tenant_id),
        dataset_id=uuid.UUID(dataset_id),
        chatbot_id=uuid.UUID(chatbot_id),
        config_version=config_version,
        status="pending",
        metrics={},
    )
    db.add(run)
    await db.flush()

    return {
        "id": str(run.id),
        "datasetId": str(run.dataset_id),
        "chatbotId": str(run.chatbot_id),
        "configVersion": run.config_version,
        "status": run.status,
        "createdAt": run.created_at.isoformat(),
    }


async def execute_run(
    db: AsyncSession,
    run_id: str,
    chat_fn,  # async callable(conversation_id, message) -> response dict
    retrieve_fn,  # async callable(query, kb_ids) -> list[RetrievedChunk]
    kb_ids: list[str],
) -> dict:
    """
    Execute an evaluation run: iterate questions, get retrieval + generation, compute metrics.

    Args:
        db: Database session
        run_id: Evaluation run ID
        chat_fn: Function to generate LLM response
        retrieve_fn: Function to retrieve chunks
        kb_ids: Knowledge base IDs for retrieval
    """
    # Load run
    result = await db.execute(select(EvaluationRun).where(EvaluationRun.id == run_id))
    run = result.scalar_one_or_none()
    if not run:
        raise ValueError(f"Run {run_id} not found")

    # Load dataset
    ds_result = await db.execute(
        select(EvaluationDataset).where(EvaluationDataset.id == run.dataset_id)
    )
    dataset = ds_result.scalar_one_or_none()
    if not dataset:
        raise ValueError("Dataset not found")

    # Mark running
    run.status = "running"
    await db.flush()

    questions = dataset.questions or []
    all_retrieval_metrics = []
    all_generation_metrics = []
    latencies = []
    total_tokens = 0

    try:
        for q in questions:
            question = q.get("question", "")
            expected_answer = q.get("expectedAnswer", "")
            expected_chunk_ids = q.get("expectedChunkIds", [])

            start = time.time()

            # Retrieve
            chunks = await retrieve_fn(question, kb_ids)
            retrieved_ids = [c.chunk_id for c in chunks]
            context = "\n".join(c.content for c in chunks)

            # Generate (simplified — uses chat_fn if available)
            answer = ""
            tokens = 0
            citations_count = 0
            if chat_fn:
                try:
                    resp = await chat_fn(question)
                    answer = resp.get("content", "")
                    tokens = resp.get("totalTokens", 0)
                    citations_count = len(resp.get("citations", []))
                except Exception as e:
                    logger.warning(f"Chat generation failed for eval: {e}")
                    answer = f"[Error: {str(e)[:100]}]"

            elapsed = time.time() - start

            # Compute metrics
            r_metrics = compute_retrieval_metrics(retrieved_ids, expected_chunk_ids)
            g_metrics = compute_generation_metrics(answer, question, context, citations_count)

            all_retrieval_metrics.append(r_metrics)
            all_generation_metrics.append(g_metrics)
            latencies.append(elapsed)
            total_tokens += tokens

        # Aggregate metrics
        num_q = max(len(questions), 1)
        aggregated = {
            "retrieval": _avg_metrics(all_retrieval_metrics),
            "generation": _avg_metrics(all_generation_metrics),
            "system": {
                "avgLatency": round(sum(latencies) / num_q, 4),
                "p50Latency": round(sorted(latencies)[len(latencies) // 2], 4) if latencies else 0,
                "p95Latency": round(sorted(latencies)[int(len(latencies) * 0.95)] if latencies else 0, 4),
                "totalTokens": total_tokens,
                "avgTokensPerQuery": round(total_tokens / num_q, 1),
                "questionsEvaluated": len(questions),
            },
        }

        run.status = "completed"
        run.metrics = aggregated
        run.completed_at = datetime.utcnow()
        await db.flush()

        return {
            "id": str(run.id),
            "status": run.status,
            "metrics": aggregated,
            "completedAt": run.completed_at.isoformat(),
        }

    except Exception as e:
        run.status = "failed"
        run.metrics = {"error": str(e)[:500]}
        await db.flush()
        raise


def _avg_metrics(metrics_list: list[dict]) -> dict:
    """Average a list of metric dicts."""
    if not metrics_list:
        return {}
    keys = metrics_list[0].keys()
    return {
        k: round(sum(m.get(k, 0) for m in metrics_list) / len(metrics_list), 4)
        for k in keys
    }


async def list_runs(
    db: AsyncSession,
    tenant_id: str,
    chatbot_id: Optional[str] = None,
) -> list[dict]:
    """List evaluation runs, optionally filtered by chatbot."""
    stmt = select(EvaluationRun).where(EvaluationRun.tenant_id == tenant_id)
    if chatbot_id:
        stmt = stmt.where(EvaluationRun.chatbot_id == chatbot_id)
    stmt = stmt.order_by(EvaluationRun.created_at.desc())

    result = await db.execute(stmt)
    runs = result.scalars().all()
    return [
        {
            "id": str(r.id),
            "datasetId": str(r.dataset_id),
            "chatbotId": str(r.chatbot_id),
            "configVersion": r.config_version,
            "status": r.status,
            "metrics": r.metrics,
            "createdAt": r.created_at.isoformat(),
            "completedAt": r.completed_at.isoformat() if r.completed_at else None,
        }
        for r in runs
    ]


async def get_run(db: AsyncSession, run_id: str) -> dict | None:
    """Get a single evaluation run with metrics."""
    result = await db.execute(select(EvaluationRun).where(EvaluationRun.id == run_id))
    r = result.scalar_one_or_none()
    if not r:
        return None
    return {
        "id": str(r.id),
        "datasetId": str(r.dataset_id),
        "chatbotId": str(r.chatbot_id),
        "configVersion": r.config_version,
        "status": r.status,
        "metrics": r.metrics,
        "createdAt": r.created_at.isoformat(),
        "completedAt": r.completed_at.isoformat() if r.completed_at else None,
    }


async def compare_runs(db: AsyncSession, run_ids: list[str]) -> list[dict]:
    """Compare metrics across multiple runs for side-by-side analysis."""
    results = []
    for rid in run_ids:
        run = await get_run(db, rid)
        if run:
            results.append(run)
    return results
