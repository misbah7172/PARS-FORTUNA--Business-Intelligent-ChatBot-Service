"""Centralized Multi-Tenant LLM Gateway.

The unified, policy-driven entry point for all LLM inference in the RAG platform.
Handles tenant policies, quota enforcement, intelligent routing, circuit breaker resilience,
retries, fallbacks, token counting, cost tracking, and structured audit logging.
"""

from __future__ import annotations
import time
import uuid
import logging
from typing import AsyncIterator, List, Optional, Callable, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.services.llm.models import (
    LLMRequest,
    LLMResponse,
    TenantLLMPolicy,
    RoutingDecision,
    RoutingPolicy,
    CircuitState,
)
from app.services.llm.registry import model_registry, ModelRegistry
from app.services.llm.router import model_router, ModelRouter
from app.services.llm.quota import quota_manager, TenantQuotaManager
from app.services.llm.resilience import circuit_breaker, retry_manager, CircuitBreaker, RetryManager
from app.services.llm.provider import ChatMessage, LLMStreamChunk
from app.services.llm.providers import get_llm_provider
from app.domain.models import Tenant, LLMRequestLog

logger = logging.getLogger("pars_fortuna.llm_gateway")


class LLMGateway:
    """Central Gateway orchestrating all LLM generation, routing, resilience, and accounting."""

    def __init__(
        self,
        registry: Optional[ModelRegistry] = None,
        router: Optional[ModelRouter] = None,
        quotas: Optional[TenantQuotaManager] = None,
        breaker: Optional[CircuitBreaker] = None,
        retries: Optional[RetryManager] = None,
    ):
        self.registry = registry or model_registry
        self.router = router or model_router
        self.quotas = quotas or quota_manager
        self.breaker = breaker or circuit_breaker
        self.retries = retries or retry_manager

    async def _resolve_tenant_policy(
        self,
        tenant_id: str,
        db: Optional[AsyncSession] = None,
    ) -> TenantLLMPolicy:
        """Fetch tenant-specific model permissions, quotas, and preferences from DB or defaults."""
        default_policy = TenantLLMPolicy(tenant_id=tenant_id)
        if not db:
            return default_policy

        try:
            stmt = select(Tenant).where(Tenant.id == uuid.UUID(tenant_id))
            result = await db.execute(stmt)
            tenant = result.scalar_one_or_none()
            if tenant:
                # Map tenant tier to limits
                tier = getattr(tenant, "subscription_tier", "starter").lower()
                if tier == "enterprise":
                    default_policy.monthly_budget_usd = 2500.0
                    default_policy.monthly_token_limit = 200000000
                    default_policy.max_concurrent_streams = 100
                elif tier == "growth":
                    default_policy.monthly_budget_usd = 750.0
                    default_policy.monthly_token_limit = 75000000
                    default_policy.max_concurrent_streams = 40
        except Exception as err:
            logger.debug(f"Could not load custom tenant policy ({err}), using standard policy.")

        return default_policy

    async def generate(
        self,
        request: LLMRequest,
        db: Optional[AsyncSession] = None,
    ) -> LLMResponse:
        """Execute non-streaming completion through intelligent routing, retries, and fallbacks."""
        start_time = time.perf_counter()
        tenant_policy = await self._resolve_tenant_policy(request.tenant_id, db)

        # 1. Pre-flight Quota & Concurrency Check
        await self.quotas.acquire_concurrency(tenant_policy)

        # 2. Extract last user query for complexity analysis
        last_query = ""
        for m in reversed(request.messages):
            if m.get("role") == "user":
                last_query = m.get("content", "")
                break

        # 3. Routing — if chatbot config specifies a direct provider, bypass router
        if request.provider_override:
            from app.services.llm.router import classify_query_complexity
            complexity = classify_query_complexity(last_query, request)
            decision = RoutingDecision(
                selected_model=request.model_preference or "gemini-2.0-flash-exp",
                selected_provider=request.provider_override,
                policy=request.routing_policy or RoutingPolicy.BALANCED,
                complexity=complexity,
                reason=f"Direct provider override: {request.provider_override}",
            )
        else:
            # Intelligent Model Routing Decision
            decision: RoutingDecision = self.router.route(request, tenant_policy, last_query)

        selected_model = decision.selected_model
        selected_provider = decision.selected_provider
        fallback_used = False
        retry_count = 0

        try:
            # Check Circuit Breaker for primary model
            if not self.breaker.allow_request(selected_model) and decision.fallback_models:
                logger.warning(
                    f"Circuit for '{selected_model}' is OPEN. Proactively falling back to '{decision.fallback_models[0]}'."
                )
                selected_model = decision.fallback_models[0]
                fallback_used = True

            # Prepare ChatMessages
            chat_messages = []
            if request.system_prompt:
                chat_messages.append(ChatMessage(role="system", content=request.system_prompt))
            for m in request.messages:
                chat_messages.append(ChatMessage(role=m.get("role", "user"), content=m.get("content", "")))

            # 4. Execute with Retry
            provider_instance = self._get_provider(selected_provider, api_key_override=request.llm_api_key)
            try:
                gen_response = await self.retries.execute(
                    lambda: provider_instance.generate(
                        messages=chat_messages,
                        model=selected_model,
                        temperature=request.temperature,
                        max_tokens=request.max_tokens,
                    ),
                    operation_name=f"Generate({selected_model})",
                )
                self.breaker.record_success(selected_model)
            except Exception as primary_err:
                self.breaker.record_failure(selected_model)
                # Fallback execution if candidates exist
                if decision.fallback_models:
                    alt_model = decision.fallback_models[0]
                    logger.warning(f"Primary model {selected_model} failed ({primary_err}). Invoking fallback {alt_model}...")
                    fallback_used = True
                    selected_model = alt_model
                    alt_provider = self._get_provider_for_model(alt_model, api_key_override=request.llm_api_key)
                    gen_response = await alt_provider.generate(
                        messages=chat_messages,
                        model=alt_model,
                        temperature=request.temperature,
                        max_tokens=request.max_tokens,
                    )
                    self.breaker.record_success(alt_model)
                else:
                    raise primary_err

            # 5. Measure Latency & Calculate Cost
            latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
            estimated_cost = self.registry.estimate_cost(
                selected_model,
                gen_response.prompt_tokens,
                gen_response.completion_tokens,
            )

            # 6. Update Tenant Real-time Usage
            await self.quotas.record_usage(
                request.tenant_id,
                gen_response.total_tokens,
                estimated_cost,
            )

            response = LLMResponse(
                content=gen_response.content,
                model=selected_model,
                provider=selected_provider,
                input_tokens=gen_response.prompt_tokens,
                output_tokens=gen_response.completion_tokens,
                total_tokens=gen_response.total_tokens,
                estimated_cost=estimated_cost,
                latency_ms=latency_ms,
                request_id=request.request_id,
                finish_reason=gen_response.finish_reason or "stop",
                routing_policy=decision.policy.value,
                routing_reason=decision.reason,
                query_complexity=decision.complexity.value,
                retry_count=retry_count,
                fallback_used=fallback_used,
            )

            # 7. Persist Telemetry Log
            if db:
                await self._persist_log(db, request, response, "success")

            return response

        except Exception as err:
            logger.error(f"LLM Gateway generation failed for tenant {request.tenant_id}: {err}")
            if db:
                failed_res = LLMResponse(
                    content="",
                    model=selected_model,
                    provider=selected_provider,
                    request_id=request.request_id,
                    latency_ms=round((time.perf_counter() - start_time) * 1000, 2),
                )
                await self._persist_log(db, request, failed_res, "error", str(err))
            raise err

        finally:
            await self.quotas.release_concurrency(request.tenant_id)

    async def stream(
        self,
        request: LLMRequest,
        is_client_disconnected: Optional[Callable[[], bool]] = None,
        db: Optional[AsyncSession] = None,
    ) -> AsyncIterator[LLMStreamChunk]:
        """Execute streaming completion with real-time token yield and telemetry tracking."""
        start_time = time.perf_counter()
        tenant_policy = await self._resolve_tenant_policy(request.tenant_id, db)

        # 1. Pre-flight Quota & Concurrency Check
        await self.quotas.acquire_concurrency(tenant_policy)

        last_query = ""
        for m in reversed(request.messages):
            if m.get("role") == "user":
                last_query = m.get("content", "")
                break

        # 2. Routing — if chatbot config specifies a direct provider, bypass router
        if request.provider_override:
            from app.services.llm.router import classify_query_complexity
            complexity = classify_query_complexity(last_query, request)
            decision = RoutingDecision(
                selected_model=request.model_preference or "gemini-2.0-flash-exp",
                selected_provider=request.provider_override,
                policy=request.routing_policy or RoutingPolicy.BALANCED,
                complexity=complexity,
                reason=f"Direct provider override: {request.provider_override}",
            )
        else:
            # Intelligent Model Routing Decision
            decision = self.router.route(request, tenant_policy, last_query)

        selected_model = decision.selected_model
        selected_provider = decision.selected_provider
        fallback_used = False

        # Check Circuit Breaker
        if not self.breaker.allow_request(selected_model) and decision.fallback_models:
            selected_model = decision.fallback_models[0]
            fallback_used = True

        chat_messages = []
        if request.system_prompt:
            chat_messages.append(ChatMessage(role="system", content=request.system_prompt))
        for m in request.messages:
            chat_messages.append(ChatMessage(role=m.get("role", "user"), content=m.get("content", "")))

        provider_instance = self._get_provider(selected_provider, api_key_override=request.llm_api_key)
        accumulated_text = []
        first_token_time = None

        try:
            async for chunk in provider_instance.stream(
                messages=chat_messages,
                model=selected_model,
                temperature=request.temperature,
                max_tokens=request.max_tokens,
            ):
                if is_client_disconnected and is_client_disconnected():
                    logger.info(f"Client disconnected during stream ({request.request_id}). Aborting.")
                    break

                if chunk.delta and first_token_time is None:
                    first_token_time = time.perf_counter()

                if chunk.delta:
                    accumulated_text.append(chunk.delta)

                yield chunk

            self.breaker.record_success(selected_model)

            # Measure final metrics
            total_time_ms = round((time.perf_counter() - start_time) * 1000, 2)
            ttft_ms = round((first_token_time - start_time) * 1000, 2) if first_token_time else total_time_ms
            full_content = "".join(accumulated_text)
            est_output_tokens = max(1, len(full_content) // 4)
            est_input_tokens = sum(len(m.get("content", "")) // 4 for m in request.messages) + (len(request.system_prompt or "") // 4)
            estimated_cost = self.registry.estimate_cost(selected_model, est_input_tokens, est_output_tokens)

            # Record usage
            await self.quotas.record_usage(request.tenant_id, est_input_tokens + est_output_tokens, estimated_cost)

            # Persist Log
            if db:
                stream_res = LLMResponse(
                    content=full_content,
                    model=selected_model,
                    provider=selected_provider,
                    input_tokens=est_input_tokens,
                    output_tokens=est_output_tokens,
                    total_tokens=est_input_tokens + est_output_tokens,
                    estimated_cost=estimated_cost,
                    latency_ms=total_time_ms,
                    ttft_ms=ttft_ms,
                    request_id=request.request_id,
                    routing_policy=decision.policy.value,
                    routing_reason=decision.reason,
                    query_complexity=decision.complexity.value,
                    fallback_used=fallback_used,
                )
                await self._persist_log(db, request, stream_res, "success")

        except Exception as err:
            self.breaker.record_failure(selected_model)
            logger.error(f"Stream error for tenant {request.tenant_id}: {err}")
            yield LLMStreamChunk(delta=f"\n[Generation error: {str(err)}]", finish_reason="error")
        finally:
            await self.quotas.release_concurrency(request.tenant_id)

    def _get_provider(self, provider_name: str, api_key_override: Optional[str] = None):
        """Instantiate provider adapter with correct API key resolution.
        
        Priority: api_key_override (per-chatbot) > env var (global)
        """
        from app.config import settings

        # Resolve API key: per-chatbot override first, then provider-specific env var
        def _resolve_key(env_attr: str) -> str:
            if api_key_override:
                return api_key_override
            return getattr(settings, env_attr, "") or ""

        if provider_name == "gemini":
            api_key = _resolve_key("google_api_key")
        elif provider_name == "openai":
            api_key = _resolve_key("openai_api_key")
        elif provider_name == "anthropic":
            api_key = _resolve_key("anthropic_api_key")
        elif provider_name == "openrouter":
            api_key = _resolve_key("openrouter_api_key")
        else:
            api_key = api_key_override or ""

        return get_llm_provider(
            provider=provider_name,
            api_key=api_key,
            ollama_url=getattr(settings, "ollama_url", "http://localhost:11434"),
            openrouter_base_url=getattr(settings, "openrouter_base_url", "https://openrouter.ai/api/v1"),
            site_url=getattr(settings, "openrouter_site_url", "https://parsfortuna.ai"),
            app_name=getattr(settings, "openrouter_app_name", "PARS FORTUNA"),
        )

    def _get_provider_for_model(self, model_id: str, api_key_override: Optional[str] = None):
        spec = self.registry.get(model_id)
        provider = spec.provider if spec else "openrouter"
        return self._get_provider(provider, api_key_override=api_key_override)

    async def _persist_log(
        self,
        db: AsyncSession,
        request: LLMRequest,
        response: LLMResponse,
        status: str,
        error_message: Optional[str] = None,
    ) -> None:
        """Write audit and cost ledger entry to PostgreSQL database."""
        try:
            tenant_uuid = uuid.UUID(request.tenant_id) if isinstance(request.tenant_id, str) else request.tenant_id
            log_entry = LLMRequestLog(
                tenant_id=tenant_uuid,
                request_id=request.request_id,
                conversation_id=request.conversation_id,
                provider=response.provider or "unknown",
                model=response.model or "unknown",
                routing_policy=response.routing_policy or "balanced",
                routing_reason=response.routing_reason or "",
                query_complexity=response.query_complexity or "normal",
                input_tokens=response.input_tokens,
                output_tokens=response.output_tokens,
                total_tokens=response.total_tokens,
                estimated_cost=response.estimated_cost,
                latency_ms=response.latency_ms,
                ttft_ms=response.ttft_ms,
                retry_count=response.retry_count,
                fallback_used=response.fallback_used,
                cache_hit=request.cache_hit,
                cache_type=request.cache_type,
                status=status,
                error_message=error_message,
            )
            db.add(log_entry)
            await db.flush()
        except Exception as log_err:
            logger.warning(f"Could not persist LLMRequestLog: {log_err}")


# Global singleton instance
llm_gateway = LLMGateway()
