"""Comprehensive Automated Test Suite for Multi-Tenant LLM Gateway & Intelligent Routing.

Covers:
  1. Model Registry & Deterministic Token Cost Calculation
  2. Query Complexity Classification (Heuristics & RAG Signals)
  3. Model Router Policies (Cost, Quality, Latency, Balanced)
  4. Tenant Quota, Budget, and Concurrency Enforcement
  5. Resilience: Circuit Breaker State Transitions & Fallback Failover
  6. End-to-End Multi-Tenant Gateway Execution (Sync & SSE Stream)
  7. Telemetry & Database Cost Ledger Persistence
"""

import sys
import os
import asyncio
import time
from uuid import uuid4

# Ensure app is on path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi import HTTPException
from app.services.llm.models import (
    LLMRequest,
    LLMResponse,
    ModelSpec,
    RoutingPolicy,
    QueryComplexity,
    CircuitState,
    TenantLLMPolicy,
    RoutingDecision,
)
from app.services.llm.registry import ModelRegistry, model_registry
from app.services.llm.router import ModelRouter, classify_query_complexity
from app.services.llm.quota import TenantQuotaManager
from app.services.llm.resilience import CircuitBreaker, RetryManager
from app.services.llm.gateway import LLMGateway
from app.database import async_session, init_db
from app.domain.models import Tenant, Chatbot, Conversation, LLMRequestLog
from sqlalchemy import select


def test_model_registry_and_pricing():
    """Test 1: Model Registry & Token Cost Formula."""
    print("Testing Model Registry & Token Cost Calculations...")
    registry = ModelRegistry()

    # Verify standard models registered
    gpt4o_mini = registry.get("openai/gpt-4o-mini")
    assert gpt4o_mini is not None
    assert gpt4o_mini.input_cost_per_1m == 0.15
    assert gpt4o_mini.output_cost_per_1m == 0.60

    claude = registry.get("anthropic/claude-3.5-sonnet")
    assert claude is not None
    assert claude.quality_score >= 95.0

    # Test cost calculation
    # 1,000,000 input ($0.15) + 500,000 output ($0.30) = $0.45
    cost = registry.estimate_cost("openai/gpt-4o-mini", 1_000_000, 500_000)
    assert abs(cost - 0.45) < 1e-4, f"Expected 0.45, got {cost}"

    # Test small turn: 1000 input + 200 output for Claude 3.5 ($3/1M in, $15/1M out)
    # (1000/1M)*3 + (200/1M)*15 = 0.003 + 0.003 = 0.006
    claude_cost = registry.estimate_cost("anthropic/claude-3.5-sonnet", 1000, 200)
    assert abs(claude_cost - 0.006) < 1e-4, f"Expected 0.006, got {claude_cost}"

    print("  [PASS] Model registry specs and pricing equations validated cleanly.")


def test_query_complexity_classification():
    """Test 2: Query Complexity Classification."""
    print("Testing Query Complexity Classification heuristics...")

    # Simple queries
    assert classify_query_complexity("Hi there!") == QueryComplexity.SIMPLE
    assert classify_query_complexity("What are your business opening hours?") == QueryComplexity.SIMPLE
    assert classify_query_complexity("Where is your headquarters located?") == QueryComplexity.SIMPLE

    # Normal queries
    assert classify_query_complexity("What is the standard warranty duration for electronics?") == QueryComplexity.NORMAL

    # Complex queries
    assert classify_query_complexity(
        "Compare the return policy and warranty clause and explain why this customer is eligible for a refund."
    ) == QueryComplexity.COMPLEX
    assert classify_query_complexity(
        "Analyze the indemnity provisions and calculate the liability cap under section 4."
    ) == QueryComplexity.COMPLEX

    # RAG Context Signals
    req_heavy = LLMRequest(
        tenant_id="t1",
        request_id="r1",
        messages=[],
        context_token_count=4500,  # heavy context
    )
    assert classify_query_complexity("Short prompt", req_heavy) == QueryComplexity.COMPLEX

    req_low_conf = LLMRequest(
        tenant_id="t1",
        request_id="r2",
        messages=[],
        retrieval_confidence=0.45,  # low confidence
        retrieved_chunks_count=2,
    )
    assert classify_query_complexity("Explain the policy", req_low_conf) == QueryComplexity.COMPLEX

    print("  [PASS] Query complexity classifier validated cleanly.")


def test_model_router_policies():
    """Test 3: Model Router Policy Selection."""
    print("Testing Model Router policy routing...")
    router = ModelRouter()
    tenant_policy = TenantLLMPolicy(tenant_id="test_tenant_1")

    # 1. Cost Optimized Policy
    req_cost = LLMRequest(
        tenant_id="test_tenant_1",
        request_id="req_c1",
        messages=[{"role": "user", "content": "What time do you close?"}],
        routing_policy=RoutingPolicy.COST_OPTIMIZED,
    )
    decision_cost = router.route(req_cost, tenant_policy, "What time do you close?")
    assert decision_cost.policy == RoutingPolicy.COST_OPTIMIZED
    # Should pick Gemini 2.0 Flash or GPT-4o-mini (lowest cost per token)
    assert decision_cost.selected_model in ["google/gemini-2.0-flash", "openai/gpt-4o-mini", "mock/mock-model"]
    print(f"  Cost-Optimized picked: {decision_cost.selected_model}")

    # 2. Quality Optimized Policy
    req_quality = LLMRequest(
        tenant_id="test_tenant_1",
        request_id="req_q1",
        messages=[{"role": "user", "content": "Synthesize the contract terms"}],
        routing_policy=RoutingPolicy.QUALITY_OPTIMIZED,
    )
    decision_quality = router.route(req_quality, tenant_policy, "Synthesize the contract terms")
    assert decision_quality.policy == RoutingPolicy.QUALITY_OPTIMIZED
    # Should pick highest quality reasoning model (Claude 3.5 Sonnet, GPT-4o, or DeepSeek R1)
    assert decision_quality.selected_model in ["anthropic/claude-3.5-sonnet", "openai/gpt-4o", "deepseek/deepseek-r1"]
    print(f"  Quality-Optimized picked: {decision_quality.selected_model}")

    # 3. Latency Optimized Policy
    req_latency = LLMRequest(
        tenant_id="test_tenant_1",
        request_id="req_l1",
        messages=[{"role": "user", "content": "Fast response needed"}],
        routing_policy=RoutingPolicy.LATENCY_OPTIMIZED,
    )
    decision_latency = router.route(req_latency, tenant_policy, "Fast response needed")
    assert decision_latency.selected_model in ["google/gemini-2.0-flash", "openai/gpt-4o-mini", "mock/mock-model"]
    print(f"  Latency-Optimized picked: {decision_latency.selected_model}")

    # 4. Explicit Model Preference
    req_pref = LLMRequest(
        tenant_id="test_tenant_1",
        request_id="req_p1",
        messages=[{"role": "user", "content": "Testing preference"}],
        model_preference="openai/gpt-4o",
    )
    decision_pref = router.route(req_pref, tenant_policy, "Testing preference")
    assert decision_pref.selected_model == "openai/gpt-4o"
    print("  Explicit preference picked: openai/gpt-4o")

    print("  [PASS] Model router policy ranking validated cleanly.")


async def test_tenant_quota_and_concurrency():
    """Test 4: Tenant Quota, Budget, and Concurrency Limiter."""
    print("Testing Tenant Quotas and Concurrency Limiting...")
    quotas = TenantQuotaManager()
    policy = TenantLLMPolicy(
        tenant_id="tenant_quota_test",
        max_concurrent_streams=2,
        monthly_budget_usd=1.00,
        monthly_token_limit=1000,
    )

    # 1. Acquire up to concurrency limit
    await quotas.acquire_concurrency(policy)
    await quotas.acquire_concurrency(policy)
    assert quotas._active_streams[policy.tenant_id] == 2

    # 2. Exceed concurrency limit
    concurrency_exceeded = False
    try:
        await quotas.acquire_concurrency(policy)
    except HTTPException as e:
        concurrency_exceeded = (e.status_code == 429)
    assert concurrency_exceeded, "Expected 429 TENANT_CONCURRENCY_EXCEEDED"

    # 3. Release concurrency
    await quotas.release_concurrency(policy.tenant_id)
    assert quotas._active_streams[policy.tenant_id] == 1

    # 4. Exceed Budget
    await quotas.record_usage(policy.tenant_id, tokens=500, estimated_cost=1.50)
    budget_exceeded = False
    try:
        await quotas.acquire_concurrency(policy)
    except HTTPException as e:
        budget_exceeded = (e.status_code == 403)
    assert budget_exceeded, "Expected 403 TENANT_BUDGET_EXCEEDED"

    print("  [PASS] Tenant quotas, budgets, and concurrency semaphores validated cleanly.")


def test_circuit_breaker_resilience():
    """Test 5: Circuit Breaker State Transitions & Fallback."""
    print("Testing Circuit Breaker State Transitions...")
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

    # Two successful probes recover the circuit
    breaker.record_success(key)
    breaker.record_success(key)
    assert breaker.get_state(key) == CircuitState.CLOSED

    print("  [PASS] Circuit breaker 3-state transitions validated cleanly.")


async def test_llm_gateway_end_to_end():
    """Test 6 & 7: LLM Gateway End-to-End Generation, Streaming, and DB Ledger."""
    print("Testing LLM Gateway End-to-End generation & DB telemetry...")
    await init_db()
    gateway = LLMGateway()

    tenant_id = uuid4()
    chatbot_id = uuid4()
    conv_id = uuid4()

    async with async_session() as session:
        # Create test tenant
        tenant = Tenant(
            id=tenant_id,
            name="Gateway Test Corp",
            slug=f"gw-{uuid4().hex[:6]}",
            api_key=f"pf_gw_{uuid4().hex[:12]}",
            subscription_tier="growth",
            is_active=True,
        )
        session.add(tenant)
        await session.flush()

        bot = Chatbot(
            id=chatbot_id,
            tenant_id=tenant_id,
            name="Gateway Test Bot",
            status="active",
        )
        session.add(bot)
        await session.flush()

        conv = Conversation(
            id=conv_id,
            tenant_id=tenant_id,
            chatbot_id=chatbot_id,
            title="Gateway Session",
        )
        session.add(conv)
        await session.commit()

    # 1. Test Synchronous Generation through Gateway
    req_sync = LLMRequest(
        tenant_id=str(tenant_id),
        request_id=f"req_sync_{uuid4().hex[:6]}",
        conversation_id=str(conv_id),
        messages=[{"role": "user", "content": "What is our company mission?"}],
        system_prompt="You are a helpful business assistant.",
        routing_policy=RoutingPolicy.BALANCED,
    )

    async with async_session() as session:
        res_sync = await gateway.generate(req_sync, db=session)
        assert res_sync.content != ""
        assert res_sync.model != ""
        assert res_sync.latency_ms > 0
        assert res_sync.routing_policy == "balanced"
        await session.commit()

    # 2. Test Streaming through Gateway
    req_stream = LLMRequest(
        tenant_id=str(tenant_id),
        request_id=f"req_str_{uuid4().hex[:6]}",
        conversation_id=str(conv_id),
        messages=[{"role": "user", "content": "Stream a short response"}],
        stream=True,
        routing_policy=RoutingPolicy.LATENCY_OPTIMIZED,
    )

    chunks = []
    async with async_session() as session:
        async for chunk in gateway.stream(req_stream, db=session):
            chunks.append(chunk.delta)
        await session.commit()

    assert len(chunks) > 0
    streamed_text = "".join(chunks)
    assert len(streamed_text) > 0

    # 3. Verify Telemetry & Cost Ledger in PostgreSQL
    async with async_session() as session:
        stmt = select(LLMRequestLog).where(LLMRequestLog.tenant_id == tenant_id)
        result = await session.execute(stmt)
        logs = result.scalars().all()
        assert len(logs) >= 2, f"Expected at least 2 request logs, found {len(logs)}"
        for log in logs:
            assert log.tenant_id == tenant_id
            assert log.provider != ""
            assert log.model != ""
            assert log.status == "success"

    print("  [PASS] LLM Gateway end-to-end sync, stream, and DB ledger validated cleanly.")


async def main():
    print("=" * 60)
    print("  RUNNING MULTI-TENANT LLM GATEWAY & ROUTING TEST SUITE")
    print("=" * 60)
    test_model_registry_and_pricing()
    test_query_complexity_classification()
    test_model_router_policies()
    await test_tenant_quota_and_concurrency()
    test_circuit_breaker_resilience()
    await test_llm_gateway_end_to_end()
    print("=" * 60)
    print("  ALL LLM GATEWAY SUITE TESTS PASSED SUCCESSFULLY!")
    print("=" * 60)


if __name__ == "__main__":
    asyncio.run(main())
