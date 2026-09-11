"""Centralized Model Registry and Token Pricing Catalog.

Provides a catalog of model specifications, benchmark scores, context capacities,
and deterministic cost calculation formulas per million tokens.
"""

from __future__ import annotations
import logging
from typing import Dict, List, Optional
from app.services.llm.models import ModelSpec

logger = logging.getLogger("pars_fortuna.registry")


class ModelRegistry:
    """Central catalog of available LLM models, specs, and pricing."""

    def __init__(self):
        self._models: Dict[str, ModelSpec] = {}
        self._load_default_catalog()

    def _load_default_catalog(self) -> None:
        """Initialize standard industry models with current benchmark metrics and pricing."""
        defaults = [
            ModelSpec(
                id="openai/gpt-4o-mini",
                name="GPT-4o Mini",
                provider="openrouter",
                context_window=128000,
                input_cost_per_1m=0.15,
                output_cost_per_1m=0.60,
                quality_score=86.0,
                speed_score=95.0,
                reasoning_score=82.0,
                availability_score=99.9,
                supports_streaming=True,
                enabled=True,
            ),
            ModelSpec(
                id="openai/gpt-4o",
                name="GPT-4o Omnimodal",
                provider="openrouter",
                context_window=128000,
                input_cost_per_1m=2.50,
                output_cost_per_1m=10.00,
                quality_score=96.0,
                speed_score=75.0,
                reasoning_score=95.0,
                availability_score=99.8,
                supports_streaming=True,
                enabled=True,
            ),
            ModelSpec(
                id="anthropic/claude-3.5-sonnet",
                name="Claude 3.5 Sonnet",
                provider="openrouter",
                context_window=200000,
                input_cost_per_1m=3.00,
                output_cost_per_1m=15.00,
                quality_score=97.5,
                speed_score=72.0,
                reasoning_score=98.0,
                availability_score=99.7,
                supports_streaming=True,
                enabled=True,
            ),
            ModelSpec(
                id="google/gemini-2.0-flash",
                name="Gemini 2.0 Flash",
                provider="openrouter",
                context_window=1048576,
                input_cost_per_1m=0.10,
                output_cost_per_1m=0.40,
                quality_score=88.5,
                speed_score=98.0,
                reasoning_score=85.0,
                availability_score=99.9,
                supports_streaming=True,
                enabled=True,
            ),
            ModelSpec(
                id="deepseek/deepseek-r1",
                name="DeepSeek R1 Reasoning",
                provider="openrouter",
                context_window=64000,
                input_cost_per_1m=0.55,
                output_cost_per_1m=2.19,
                quality_score=95.0,
                speed_score=65.0,
                reasoning_score=97.0,
                availability_score=99.0,
                supports_streaming=True,
                enabled=True,
            ),
            ModelSpec(
                id="meta-llama/llama-3.3-70b-instruct",
                name="Llama 3.3 70B Instruct",
                provider="openrouter",
                context_window=128000,
                input_cost_per_1m=0.40,
                output_cost_per_1m=0.40,
                quality_score=89.0,
                speed_score=85.0,
                reasoning_score=86.0,
                availability_score=99.5,
                supports_streaming=True,
                enabled=True,
            ),
            ModelSpec(
                id="mock/mock-model",
                name="PARS FORTUNA Mock Simulator",
                provider="mock",
                context_window=32000,
                input_cost_per_1m=0.0,
                output_cost_per_1m=0.0,
                quality_score=70.0,
                speed_score=100.0,
                reasoning_score=70.0,
                availability_score=100.0,
                supports_streaming=True,
                enabled=True,
            ),
            # ── Native Gemini Provider Models (direct Google API, no OpenRouter) ──
            ModelSpec(
                id="gemini-3.6-flash",
                name="Gemini 3.6 Flash",
                provider="gemini",
                context_window=1048576,
                input_cost_per_1m=0.10,
                output_cost_per_1m=0.40,
                quality_score=92.0,
                speed_score=99.0,
                reasoning_score=90.0,
                availability_score=99.9,
                supports_streaming=True,
                enabled=True,
            ),
            ModelSpec(
                id="gemini-2.5-flash",
                name="Gemini 2.5 Flash",
                provider="gemini",
                context_window=1048576,
                input_cost_per_1m=0.10,
                output_cost_per_1m=0.40,
                quality_score=90.0,
                speed_score=99.0,
                reasoning_score=88.0,
                availability_score=99.9,
                supports_streaming=True,
                enabled=True,
            ),
            ModelSpec(
                id="gemini-2.0-flash-exp",
                name="Gemini 2.0 Flash (Experimental)",
                provider="gemini",
                context_window=1048576,
                input_cost_per_1m=0.0,
                output_cost_per_1m=0.0,
                quality_score=89.0,
                speed_score=99.0,
                reasoning_score=86.0,
                availability_score=99.9,
                supports_streaming=True,
                enabled=True,
            ),
            ModelSpec(
                id="gemini-2.0-flash",
                name="Gemini 2.0 Flash",
                provider="gemini",
                context_window=1048576,
                input_cost_per_1m=0.10,
                output_cost_per_1m=0.40,
                quality_score=88.5,
                speed_score=98.0,
                reasoning_score=85.0,
                availability_score=99.9,
                supports_streaming=True,
                enabled=True,
            ),
            ModelSpec(
                id="gemini-1.5-flash",
                name="Gemini 1.5 Flash",
                provider="gemini",
                context_window=1000000,
                input_cost_per_1m=0.075,
                output_cost_per_1m=0.30,
                quality_score=85.0,
                speed_score=97.0,
                reasoning_score=82.0,
                availability_score=99.9,
                supports_streaming=True,
                enabled=True,
            ),
            ModelSpec(
                id="gemini-1.5-pro",
                name="Gemini 1.5 Pro",
                provider="gemini",
                context_window=2000000,
                input_cost_per_1m=3.50,
                output_cost_per_1m=10.50,
                quality_score=95.0,
                speed_score=75.0,
                reasoning_score=94.0,
                availability_score=99.8,
                supports_streaming=True,
                enabled=True,
            ),
        ]
        for spec in defaults:
            self._models[spec.id] = spec

    def get(self, model_id: str) -> Optional[ModelSpec]:
        """Retrieve model metadata by ID."""
        return self._models.get(model_id)

    def list_models(self, enabled_only: bool = True) -> List[ModelSpec]:
        """Return all registered models."""
        if enabled_only:
            return [m for m in self._models.values() if m.enabled]
        return list(self._models.values())

    def register(self, spec: ModelSpec) -> None:
        """Register or update a model specification."""
        self._models[spec.id] = spec
        logger.info(f"Registered model {spec.id} (provider={spec.provider})")

    def estimate_cost(self, model_id: str, input_tokens: int, output_tokens: int) -> float:
        """Calculate estimated cost in USD based on actual token usage."""
        spec = self.get(model_id)
        if not spec:
            # Fallback estimation based on lightweight default
            return round((input_tokens * 0.15 + output_tokens * 0.60) / 1_000_000, 6)
        
        in_cost = (input_tokens / 1_000_000) * spec.input_cost_per_1m
        out_cost = (output_tokens / 1_000_000) * spec.output_cost_per_1m
        return round(in_cost + out_cost, 6)


# Global singleton instance
model_registry = ModelRegistry()
