"""Intelligent Model Router and Query Complexity Classifier.

Evaluates user queries, RAG context signals, tenant policies, and model performance metrics
to dynamically route requests to the most cost-effective and capable LLM.
"""

from __future__ import annotations
import re
import logging
from typing import List, Optional
from app.services.llm.models import (
    LLMRequest,
    ModelSpec,
    RoutingPolicy,
    QueryComplexity,
    TenantLLMPolicy,
    RoutingDecision,
)
from app.services.llm.registry import model_registry

logger = logging.getLogger("pars_fortuna.router")

# Keyword heuristics for fast complexity classification
SIMPLE_PATTERNS = [
    r"\b(hello|hi|hey|greetings|good\s+(morning|afternoon|evening))\b",
    r"\b(what\s+is\s+your\s+name|who\s+are\s+you|what\s+can\s+you\s+do)\b",
    r"\b(hours|opening\s+hours|address|location|phone|email|contact|website)\b",
    r"\b(thank\s+you|thanks|bye|goodbye)\b",
]

COMPLEX_PATTERNS = [
    r"\b(compare|contrast|difference\s+between|versus|vs\.?)\b",
    r"\b(analyze|evaluation|synthesize|reconcile|cross-reference)\b",
    r"\b(calculate|compute|mathematical|formula|interest\s+rate)\b",
    r"\b(clause|liability\s+clause|indemnity|arbitration|breach\s+of\s+contract)\b",
    r"\b(step-by-step|detailed\s+breakdown|comprehensive\s+review)\b",
    r"\b(why\s+did|explain\s+the\s+root\s+cause|how\s+does\s+the\s+mechanism)\b",
]


def classify_query_complexity(query: str, request: Optional[LLMRequest] = None) -> QueryComplexity:
    """
    Classify query difficulty based on textual intent, token length, and RAG context size.
    """
    text = query.strip().lower()

    # Explicit override if flagged by upstream reasoning engine
    if request and request.requires_deep_reasoning:
        return QueryComplexity.COMPLEX

    # Context size threshold (large multi-document contexts require high reasoning)
    if request and request.context_token_count > 3500:
        return QueryComplexity.COMPLEX

    # Low retrieval confidence requires stronger model to avoid fabrication
    if request and request.retrieval_confidence < 0.65 and request.retrieved_chunks_count > 0:
        return QueryComplexity.COMPLEX

    # Check complex keyword patterns
    for pat in COMPLEX_PATTERNS:
        if re.search(pat, text):
            return QueryComplexity.COMPLEX

    # Short simple queries with no heavy context
    if len(text) < 40:
        for pat in SIMPLE_PATTERNS:
            if re.search(pat, text):
                return QueryComplexity.SIMPLE

    # Length-based heuristic
    if len(text) < 50 and (not request or request.context_token_count < 1000):
        return QueryComplexity.SIMPLE

    if len(text) > 300 or (request and request.retrieved_chunks_count >= 4):
        return QueryComplexity.COMPLEX

    return QueryComplexity.NORMAL


class ModelRouter:
    """Orchestrates dynamic model selection based on policy and request characteristics."""

    def __init__(self, registry=None):
        self.registry = registry or model_registry

    def route(
        self,
        request: LLMRequest,
        tenant_policy: TenantLLMPolicy,
        last_user_query: str = "",
    ) -> RoutingDecision:
        """
        Resolve the best model and fallback sequence for a given request.
        """
        # 1. Determine Effective Policy & Query Complexity
        policy = request.routing_policy or tenant_policy.default_routing_policy
        complexity = classify_query_complexity(last_user_query, request)

        # 2. Filter Candidate Models by Tenant Authorization
        all_models = self.registry.list_models(enabled_only=True)
        candidates = [
            m for m in all_models
            if m.id in tenant_policy.allowed_models and m.provider in tenant_policy.allowed_providers
        ]

        if not candidates:
            logger.warning(f"No authorized models for tenant {tenant_policy.tenant_id}, using default fallback.")
            return RoutingDecision(
                selected_model=tenant_policy.default_model,
                selected_provider="openrouter",
                policy=policy,
                complexity=complexity,
                reason="Default tenant fallback — no authorized models matched filter",
                fallback_models=[tenant_policy.fallback_model],
            )

        # 3. If client has authorized model preference, evaluate it first
        if request.model_preference:
            matched_pref = next((m for m in candidates if m.id == request.model_preference), None)
            if matched_pref:
                fallback_list = [m.id for m in candidates if m.id != matched_pref.id]
                return RoutingDecision(
                    selected_model=matched_pref.id,
                    selected_provider=matched_pref.provider,
                    policy=policy,
                    complexity=complexity,
                    reason=f"Tenant explicit model preference ({matched_pref.id})",
                    fallback_models=fallback_list,
                )

        # 4. Apply Policy-Based Scoring & Ranking
        scored_candidates = []
        for m in candidates:
            score = self._compute_score(m, policy, complexity)
            scored_candidates.append((score, m))

        # Sort highest score first
        scored_candidates.sort(key=lambda x: x[0], reverse=True)

        best_score, best_model = scored_candidates[0]
        fallbacks = [m.id for _, m in scored_candidates[1:4]]

        reason = (
            f"Policy '{policy.value}' + Complexity '{complexity.value}' "
            f"selected '{best_model.name}' (score: {best_score:.2f})"
        )

        return RoutingDecision(
            selected_model=best_model.id,
            selected_provider=best_model.provider,
            policy=policy,
            complexity=complexity,
            reason=reason,
            score=round(best_score, 2),
            fallback_models=fallbacks,
        )

    def _compute_score(
        self,
        model: ModelSpec,
        policy: RoutingPolicy,
        complexity: QueryComplexity,
    ) -> float:
        """Calculate numerical fitness score for a candidate model."""
        cost_metric = (model.input_cost_per_1m + model.output_cost_per_1m) / 2.0
        normalized_cost = min(cost_metric / 15.0, 1.0) * 100.0  # 0 to 100

        if policy == RoutingPolicy.COST_OPTIMIZED:
            # If query is complex, penalize low quality models heavily
            quality_penalty = max(0.0, 85.0 - model.quality_score) * 2.0 if complexity == QueryComplexity.COMPLEX else 0.0
            return 100.0 - normalized_cost + (model.speed_score * 0.1) - quality_penalty

        elif policy == RoutingPolicy.QUALITY_OPTIMIZED:
            reasoning_weight = 0.5 if complexity == QueryComplexity.COMPLEX else 0.3
            quality_weight = 0.5 if complexity == QueryComplexity.COMPLEX else 0.7
            return (model.quality_score * quality_weight) + (model.reasoning_score * reasoning_weight)

        elif policy == RoutingPolicy.LATENCY_OPTIMIZED:
            return (model.speed_score * 0.7) + (model.availability_score * 0.2) + (model.quality_score * 0.1)

        else:  # RoutingPolicy.BALANCED
            if complexity == QueryComplexity.SIMPLE:
                # Prioritize speed and low cost for simple factoids
                return (model.speed_score * 0.5) + (model.quality_score * 0.3) - (normalized_cost * 0.3)
            elif complexity == QueryComplexity.COMPLEX:
                # Prioritize deep reasoning and quality for complex tasks
                return (model.quality_score * 0.5) + (model.reasoning_score * 0.3) + (model.speed_score * 0.2) - (normalized_cost * 0.1)
            else:
                # Standard balanced formula
                return (
                    (model.quality_score * 0.45)
                    + (model.speed_score * 0.30)
                    + (model.availability_score * 0.15)
                    - (normalized_cost * 0.15)
                )


# Global singleton instance
model_router = ModelRouter()
