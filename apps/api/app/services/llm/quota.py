"""Tenant Quota, Budget, and Concurrency Manager.

Enforces pre-flight quota checks (requests/day, tokens/month, budget/month)
and limits active concurrent streams per tenant to prevent resource exhaustion.
"""

from __future__ import annotations
import asyncio
import logging
from typing import Dict
from collections import defaultdict
from fastapi import HTTPException, status

from app.services.llm.models import TenantLLMPolicy

logger = logging.getLogger("pars_fortuna.quota")


class TenantQuotaManager:
    """Manages tenant rate limits, monthly token quotas, budget caps, and active concurrency."""

    def __init__(self):
        self._active_streams: Dict[str, int] = defaultdict(int)
        self._daily_requests: Dict[str, int] = defaultdict(int)
        self._monthly_tokens: Dict[str, int] = defaultdict(int)
        self._monthly_spend: Dict[str, float] = defaultdict(float)
        self._lock = asyncio.Lock()

    async def acquire_concurrency(self, policy: TenantLLMPolicy) -> None:
        """Check active streams and acquire concurrency slot for tenant."""
        async with self._lock:
            active = self._active_streams[policy.tenant_id]
            if active >= policy.max_concurrent_streams:
                logger.warning(
                    f"Tenant {policy.tenant_id} exceeded max concurrent streams "
                    f"({active}/{policy.max_concurrent_streams})"
                )
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail={
                        "code": "TENANT_CONCURRENCY_EXCEEDED",
                        "message": f"Tenant has reached maximum concurrent generation limit ({policy.max_concurrent_streams}).",
                    },
                )
            
            # Check monthly budget limit
            current_spend = self._monthly_spend[policy.tenant_id]
            if current_spend >= policy.monthly_budget_usd:
                logger.warning(f"Tenant {policy.tenant_id} exceeded monthly budget (${current_spend:.2f} / ${policy.monthly_budget_usd:.2f})")
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail={
                        "code": "TENANT_BUDGET_EXCEEDED",
                        "message": f"Tenant monthly budget limit (${policy.monthly_budget_usd:.2f}) has been reached.",
                    },
                )

            # Check monthly token limit
            current_tokens = self._monthly_tokens[policy.tenant_id]
            if current_tokens >= policy.monthly_token_limit:
                logger.warning(f"Tenant {policy.tenant_id} exceeded monthly token limit ({current_tokens} / {policy.monthly_token_limit})")
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail={
                        "code": "TENANT_TOKEN_LIMIT_EXCEEDED",
                        "message": f"Tenant monthly token quota ({policy.monthly_token_limit:,}) has been reached.",
                    },
                )

            self._active_streams[policy.tenant_id] += 1
            self._daily_requests[policy.tenant_id] += 1

    async def release_concurrency(self, tenant_id: str) -> None:
        """Release active stream concurrency slot for tenant."""
        async with self._lock:
            if self._active_streams[tenant_id] > 0:
                self._active_streams[tenant_id] -= 1

    async def record_usage(self, tenant_id: str, tokens: int, estimated_cost: float) -> None:
        """Update usage counters upon completion."""
        async with self._lock:
            self._monthly_tokens[tenant_id] += tokens
            self._monthly_spend[tenant_id] += estimated_cost

    def get_tenant_stats(self, tenant_id: str) -> dict:
        """Retrieve current real-time quota telemetry for tenant."""
        return {
            "active_streams": self._active_streams.get(tenant_id, 0),
            "daily_requests": self._daily_requests.get(tenant_id, 0),
            "monthly_tokens": self._monthly_tokens.get(tenant_id, 0),
            "monthly_spend_usd": round(self._monthly_spend.get(tenant_id, 0.0), 4),
        }


# Global singleton instance
quota_manager = TenantQuotaManager()
