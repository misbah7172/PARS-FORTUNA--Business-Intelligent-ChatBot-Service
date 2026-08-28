"""Resilience Subsystem: Circuit Breakers, Exponential Backoff Retries, and Health Tracking.

Protects upstream providers against cascading failures, handles transient 429/5xx errors gracefully,
and triggers automatic failover when a provider trips its circuit.
"""

from __future__ import annotations
import time
import random
import asyncio
import logging
from typing import Dict, Optional, Callable, Any, TypeVar, Coroutine
from app.services.llm.models import CircuitState

logger = logging.getLogger("pars_fortuna.resilience")

T = TypeVar("T")


class CircuitBreaker:
    """Tracks provider failure rates and implements 3-state circuit trip logic."""

    def __init__(self, failure_threshold: int = 4, cooldown_seconds: float = 30.0):
        self.failure_threshold = failure_threshold
        self.cooldown_seconds = cooldown_seconds
        
        # State tracking: key -> dict
        self._states: Dict[str, CircuitState] = {}
        self._failure_counts: Dict[str, int] = {}
        self._last_failure_times: Dict[str, float] = {}
        self._success_counts_half_open: Dict[str, int] = {}

    def allow_request(self, key: str) -> bool:
        """Check if request to given provider/model key is permitted."""
        state = self._states.get(key, CircuitState.CLOSED)

        if state == CircuitState.CLOSED:
            return True

        if state == CircuitState.OPEN:
            last_fail = self._last_failure_times.get(key, 0.0)
            if time.time() - last_fail > self.cooldown_seconds:
                logger.info(f"Circuit for '{key}' transitioned from OPEN to HALF_OPEN (probing recovery).")
                self._states[key] = CircuitState.HALF_OPEN
                self._success_counts_half_open[key] = 0
                return True
            return False

        if state == CircuitState.HALF_OPEN:
            # Allow limited probe requests in HALF_OPEN state
            return True

        return True

    def record_success(self, key: str) -> None:
        """Record successful execution."""
        state = self._states.get(key, CircuitState.CLOSED)
        if state == CircuitState.HALF_OPEN:
            self._success_counts_half_open[key] = self._success_counts_half_open.get(key, 0) + 1
            if self._success_counts_half_open[key] >= 2:
                logger.info(f"Circuit for '{key}' fully RECOVERED. State reset to CLOSED.")
                self._states[key] = CircuitState.CLOSED
                self._failure_counts[key] = 0
        else:
            self._failure_counts[key] = 0

    def record_failure(self, key: str) -> None:
        """Record failed execution and trip circuit if threshold exceeded."""
        self._last_failure_times[key] = time.time()
        self._failure_counts[key] = self._failure_counts.get(key, 0) + 1
        count = self._failure_counts[key]

        state = self._states.get(key, CircuitState.CLOSED)
        if state == CircuitState.HALF_OPEN or count >= self.failure_threshold:
            logger.warning(
                f"Circuit for '{key}' TRIPPED to OPEN state ({count} consecutive failures). "
                f"Cooldown: {self.cooldown_seconds}s"
            )
            self._states[key] = CircuitState.OPEN

    def get_state(self, key: str) -> CircuitState:
        """Return the current circuit state for a provider/model."""
        self.allow_request(key)  # trigger cooldown check if needed
        return self._states.get(key, CircuitState.CLOSED)


class RetryManager:
    """Executes async tasks with jittered exponential backoff for transient failures."""

    def __init__(self, max_retries: int = 2, base_delay: float = 0.5, max_delay: float = 4.0):
        self.max_retries = max_retries
        self.base_delay = base_delay
        self.max_delay = max_delay

    @staticmethod
    def is_retryable_error(exc: Exception) -> bool:
        """Determine if an exception is safe and worthwhile to retry."""
        msg = str(exc).lower()
        # Retry on rate limits, timeouts, and gateway connection drops
        if any(w in msg for w in ["429", "timeout", "timed out", "503", "502", "504", "connection reset", "broken pipe"]):
            return True
        # Do not retry 400 (Bad Request), 401 (Unauthorized), 403 (Forbidden), or prompt validation errors
        if any(w in msg for w in ["400", "401", "403", "unauthorized", "invalid_api_key", "quota_exceeded"]):
            return False
        return False

    async def execute(
        self,
        func: Callable[[], Coroutine[Any, Any, T]],
        operation_name: str = "LLM Generation",
    ) -> T:
        """Execute async coroutine with retries."""
        last_exc: Optional[Exception] = None
        for attempt in range(self.max_retries + 1):
            try:
                return await func()
            except Exception as exc:
                last_exc = exc
                if attempt < self.max_retries and self.is_retryable_error(exc):
                    delay = min(self.base_delay * (2 ** attempt) + random.uniform(0.1, 0.4), self.max_delay)
                    logger.warning(
                        f"{operation_name} attempt {attempt + 1} failed with retryable error: {exc}. "
                        f"Retrying in {delay:.2f}s..."
                    )
                    await asyncio.sleep(delay)
                else:
                    raise exc
        raise last_exc or RuntimeError(f"{operation_name} failed after retries.")


# Global singleton instances
circuit_breaker = CircuitBreaker()
retry_manager = RetryManager()
