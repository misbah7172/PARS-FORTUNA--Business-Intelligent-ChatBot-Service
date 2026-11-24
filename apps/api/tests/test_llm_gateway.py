"""Tests for LLM Gateway: Model Registry, Routing, Quotas, and Circuit Breakers."""

import pytest
import time
from fastapi import HTTPException
from app.services.llm.models import (
    LLMRequest,
    RoutingPolicy,
    QueryComplexity,
    CircuitState,
    TenantLLMPolicy,
)
from app.services.llm.registry import ModelRegistry
from app.services.llm.router import ModelRouter, classify_query_complexity
from app.services.llm.quota import TenantQuotaManager
from app.services.llm.resilience import CircuitBreaker


def test_model_registry_and_pricing():
    """Verify registry pricing equations and token calculations."""
    registry = ModelRegistry()
    gpt4o_mini = registry.get("openai/gpt-4o-mini")
    assert gpt4o_mini is not None
    assert gpt4o_mini.input_cost_per_1m == 0.15
    assert gpt4o_mini.output_cost_per_1m == 0.60

    # 1,000,000 input ($0.15) + 500,000 output ($0.30) = $0.45
    cost = registry.estimate_cost("openai/gpt-4o-mini", 1_000_000, 500_000)
    assert abs(cost - 0.45) < 1e-4


def test_query_complexity_classification():
    """Verify heuristic complexity classifier."""
    # Simple query
    assert classify_query_complexity("Hi there!") == QueryComplexity.SIMPLE
    assert classify_query_complexity("Where is your headquarters located?") == QueryComplexity.SIMPLE

    # Normal query
    assert classify_query_complexity("What is the standard warranty duration for electronics?") == QueryComplexity.NORMAL

    # Complex query
    assert classify_query_complexity(
        "Analyze the indemnity provisions and calculate the liability cap under section 4."
    ) == QueryComplexity.COMPLEX

    # RAG Context Signals
    req_heavy = LLMRequest(
        tenant_id="t1",
        request_id="r1",
        messages=[],
        context_token_count=4500,
    )
    assert classify_query_complexity("Short prompt", req_heavy) == QueryComplexity.COMPLEX


def test_model_router_policies():
    """Verify router selects appropriate models based on policy."""
    router = ModelRouter()
    tenant_policy = TenantLLMPolicy(tenant_id="test_tenant_1")

    # 1. Cost-optimized policy
    req_cost = LLMRequest(
        tenant_id="test_tenant_1",
        request_id="req_c1",
        messages=[{"role": "user", "content": "What time do you close?"}],
        routing_policy=RoutingPolicy.COST_OPTIMIZED,
    )
    decision_cost = router.route(req_cost, tenant_policy, "What time do you close?")
    assert decision_cost.policy == RoutingPolicy.COST_OPTIMIZED
    assert decision_cost.selected_model in ["google/gemini-2.0-flash", "openai/gpt-4o-mini", "mock/mock-model"]

    # 2. Quality-optimized policy
    req_quality = LLMRequest(
        tenant_id="test_tenant_1",
        request_id="req_q1",
        messages=[{"role": "user", "content": "Synthesize the contract terms"}],
        routing_policy=RoutingPolicy.QUALITY_OPTIMIZED,
    )
    decision_quality = router.route(req_quality, tenant_policy, "Synthesize the contract terms")
    assert decision_quality.policy == RoutingPolicy.QUALITY_OPTIMIZED
    assert decision_quality.selected_model in ["anthropic/claude-3.5-sonnet", "openai/gpt-4o", "deepseek/deepseek-r1"]

    # 3. Explicit Model Preference
    req_pref = LLMRequest(
        tenant_id="test_tenant_1",
        request_id="req_p1",
        messages=[{"role": "user", "content": "Testing preference"}],
        model_preference="openai/gpt-4o",
    )
    decision_pref = router.route(req_pref, tenant_policy, "Testing preference")
    assert decision_pref.selected_model == "openai/gpt-4o"


@pytest.mark.asyncio
async def test_tenant_quota_and_concurrency():
    """Verify concurrency limiting and monthly budget tracking."""
    quotas = TenantQuotaManager()
    policy = TenantLLMPolicy(
        tenant_id="tenant_quota_test",
        max_concurrent_streams=2,
        monthly_budget_usd=1.00,
        monthly_token_limit=1000,
    )

    # Acquire up to concurrency limit
    await quotas.acquire_concurrency(policy)
    await quotas.acquire_concurrency(policy)
    assert quotas._active_streams[policy.tenant_id] == 2

    # Exceed concurrency limit (should raise 429)
    with pytest.raises(HTTPException) as exc_info:
        await quotas.acquire_concurrency(policy)
    assert exc_info.value.status_code == 429

    # Release slot
    await quotas.release_concurrency(policy.tenant_id)
    assert quotas._active_streams[policy.tenant_id] == 1

    # Record spend that exceeds budget
    await quotas.record_usage(policy.tenant_id, tokens=500, estimated_cost=1.50)
    with pytest.raises(HTTPException) as exc_budget:
        await quotas.acquire_concurrency(policy)
    assert exc_budget.value.status_code == 403


def test_circuit_breaker_state_transitions():
    """Verify Circuit Breaker 3-state transitions (Closed -> Open -> Half-Open -> Closed)."""
    breaker = CircuitBreaker(failure_threshold=3, cooldown_seconds=0.2)
    key = "test_provider_model"

    assert breaker.get_state(key) == CircuitState.CLOSED
    assert breaker.allow_request(key) is True

    # Record 3 failures to trip circuit
    breaker.record_failure(key)
    breaker.record_failure(key)
    assert breaker.get_state(key) == CircuitState.CLOSED
    breaker.record_failure(key)

    # Now circuit must be OPEN
    assert breaker.get_state(key) == CircuitState.OPEN
    assert breaker.allow_request(key) is False

    # Wait for cooldown
    time.sleep(0.25)
    # Probing in HALF_OPEN
    assert breaker.allow_request(key) is True
    assert breaker.get_state(key) == CircuitState.HALF_OPEN

    # Two successful probes recover the circuit back to CLOSED
    breaker.record_success(key)
    breaker.record_success(key)
    assert breaker.get_state(key) == CircuitState.CLOSED
