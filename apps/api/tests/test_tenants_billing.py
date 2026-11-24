"""Tests for Tenant Billing, Metering Aggregation, and Telemetry Usage endpoints."""

import uuid
from datetime import datetime, timedelta
import pytest
from unittest.mock import AsyncMock, MagicMock
from app.api.v1.tenants import get_tenant_usage, get_tenants_billing_summary
from app.domain.models import Tenant


@pytest.mark.asyncio
async def test_tenant_usage_telemetry_aggregation():
    """Verify get_tenant_usage calculates accurate LLM costs, cache savings, and token usage from LLMRequestLog."""
    tenant_id = uuid.uuid4()
    test_tenant = Tenant(
        id=tenant_id,
        name="Acme Corp",
        slug="acme-corp",
        subscription_tier="pro",
        subscription_status="active",
        monthly_spend=99.0,
        created_at=datetime.utcnow() - timedelta(days=10),
    )

    # Mock database session
    mock_db = AsyncMock()

    # Define mock query returns in sequence:
    # 1. select(Tenant)
    res_tenant = MagicMock()
    res_tenant.scalar_one_or_none.return_value = test_tenant

    # 2. llm_totals_stmt
    llm_totals_row = MagicMock(
        total_requests=42,
        input_tokens=15000,
        output_tokens=5000,
        total_tokens=20000,
        llm_cost=0.035,
        avg_latency_ms=210.5,
    )
    res_llm_totals = MagicMock()
    res_llm_totals.one_or_none.return_value = llm_totals_row

    # 3. cache_hits_stmt
    res_cache_hits = MagicMock()
    res_cache_hits.scalar.return_value = 10

    # 4. msg_query (legacy fallback)
    res_msg = MagicMock()
    res_msg.scalar.return_value = 42

    # 5. chunk_tokens_query (legacy fallback)
    res_chunks = MagicMock()
    res_chunks.scalar.return_value = 1000

    # 6. msg_chars_query (legacy fallback)
    res_chars = MagicMock()
    res_chars.scalar.return_value = 4000

    # 7. doc_query (vector storage)
    res_doc = MagicMock()
    res_doc.first.return_value = (500000, 20)  # ~500KB raw + 20 chunks

    # 8. model_breakdown_stmt
    model_row = MagicMock(
        model="openai/gpt-4o-mini",
        requests=42,
        tokens=20000,
        cost=0.035,
    )
    res_models = MagicMock()
    res_models.all.return_value = [model_row]

    # 9. daily_stmt
    today = datetime.utcnow().date()
    daily_row = MagicMock(
        day=today,
        queries=12,
        tokens=6000,
        cost=0.010,
    )
    res_daily = MagicMock()
    res_daily.all.return_value = [daily_row]

    mock_db.execute.side_effect = [
        res_tenant,
        res_llm_totals,
        res_cache_hits,
        res_msg,
        res_chunks,
        res_chars,
        res_doc,
        res_models,
        res_daily,
    ]

    usage = await get_tenant_usage(str(tenant_id), mock_db)

    assert usage["tenant_id"] == str(tenant_id)
    assert usage["tenant_name"] == "Acme Corp"
    assert usage["subscription_tier"] == "pro"
    assert usage["queries_this_month"] == 42
    assert usage["tokens_used"] == 20000
    assert usage["input_tokens"] == 15000
    assert usage["output_tokens"] == 5000
    assert usage["llm_cost"] == 0.035
    assert usage["cost_saved"] == 0.02  # 10 cache hits * 0.002
    assert usage["cache_hit_rate"] == round(10 / 42, 4)
    assert usage["avg_latency_ms"] == 210.5
    assert usage["base_cost"] == 99.0
    assert usage["estimated_total_bill"] == 99.03  # 99.0 + 0.035
    assert len(usage["models_used"]) == 1
    assert usage["models_used"][0]["model"] == "openai/gpt-4o-mini"
    assert len(usage["daily_metrics"]) == 7


@pytest.mark.asyncio
async def test_tenant_usage_legacy_fallback():
    """Verify get_tenant_usage gracefully handles tenants with zero LLMRequestLog entries."""
    tenant_id = uuid.uuid4()
    test_tenant = Tenant(
        id=tenant_id,
        name="Legacy Startup",
        slug="legacy-startup",
        subscription_tier="starter",
        subscription_status="active",
        monthly_spend=29.0,
    )

    mock_db = AsyncMock()

    # 1. select(Tenant)
    res_tenant = MagicMock()
    res_tenant.scalar_one_or_none.return_value = test_tenant

    # 2. llm_totals_stmt (empty)
    res_llm_totals = MagicMock()
    res_llm_totals.one_or_none.return_value = None

    # 3. cache_hits_stmt (empty)
    res_cache_hits = MagicMock()
    res_cache_hits.scalar.return_value = 0

    # 4. msg_query (fallback queries)
    res_msg = MagicMock()
    res_msg.scalar.return_value = 15

    # 5. chunk_tokens_query (fallback chunk tokens)
    res_chunks = MagicMock()
    res_chunks.scalar.return_value = 800

    # 6. msg_chars_query (fallback message tokens)
    res_chars = MagicMock()
    res_chars.scalar.return_value = 1600  # 1600 / 4 = 400 tokens

    # 7. doc_query (storage)
    res_doc = MagicMock()
    res_doc.first.return_value = (100000, 5)

    # 8. model_breakdown_stmt (empty)
    res_models = MagicMock()
    res_models.all.return_value = []

    # 9. daily_stmt (empty)
    res_daily = MagicMock()
    res_daily.all.return_value = []

    mock_db.execute.side_effect = [
        res_tenant,
        res_llm_totals,
        res_cache_hits,
        res_msg,
        res_chunks,
        res_chars,
        res_doc,
        res_models,
        res_daily,
    ]

    usage = await get_tenant_usage(str(tenant_id), mock_db)

    assert usage["tenant_id"] == str(tenant_id)
    assert usage["subscription_tier"] == "starter"
    assert usage["queries_this_month"] == 15
    assert usage["tokens_used"] == 1200  # 800 kb_tokens + 400 chat_tokens
    assert usage["llm_cost"] == 0.0
    assert usage["base_cost"] == 29.0
    assert usage["estimated_total_bill"] == 29.0


@pytest.mark.asyncio
async def test_get_tenants_billing_summary():
    """Verify get_tenants_billing_summary aggregates platform-wide revenue, token spend, and margins."""
    t1 = Tenant(
        id=uuid.uuid4(),
        name="Tenant One",
        slug="tenant-one",
        subscription_tier="pro",
        is_active=True,
    )
    t2 = Tenant(
        id=uuid.uuid4(),
        name="Tenant Two",
        slug="tenant-two",
        subscription_tier="starter",
        is_active=True,
    )

    mock_db = AsyncMock()

    # 1. select active tenants
    res_tenants = MagicMock()
    res_tenants.scalars.return_value.all.return_value = [t1, t2]

    # 2. t1 LLMRequestLog summary
    row_t1 = MagicMock(reqs=100, tokens=50000, cost=0.10)
    res_t1 = MagicMock()
    res_t1.one_or_none.return_value = row_t1

    # 3. t2 LLMRequestLog summary
    row_t2 = MagicMock(reqs=20, tokens=8000, cost=0.015)
    res_t2 = MagicMock()
    res_t2.one_or_none.return_value = row_t2

    mock_db.execute.side_effect = [res_tenants, res_t1, res_t2]

    summary = await get_tenants_billing_summary(mock_db)

    assert len(summary["tenants"]) == 2
    assert summary["tenants"][0]["tenant_name"] == "Tenant One"
    assert summary["tenants"][0]["base_cost"] == 99.0
    assert summary["tenants"][1]["tenant_name"] == "Tenant Two"
    assert summary["tenants"][1]["base_cost"] == 29.0

    # Total revenue = (99 + 0.10) + (29 + 0.015) = 128.115 rounds to 128.12
    assert summary["platform_total_revenue"] == 128.12
    assert summary["platform_total_llm_cost"] == 0.115
    assert summary["platform_total_tokens"] == 58000
    assert summary["platform_gross_margin"] == round(128.12 - 0.115, 2)
