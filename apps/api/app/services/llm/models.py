"""Gateway Request, Response, Policy, and Specification Models.

Defines normalized, provider-neutral data structures used across the entire LLM Gateway subsystem.
"""

from __future__ import annotations
from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class RoutingPolicy(str, Enum):
    """Routing strategies for dynamic model selection."""
    COST_OPTIMIZED = "cost_optimized"
    QUALITY_OPTIMIZED = "quality_optimized"
    LATENCY_OPTIMIZED = "latency_optimized"
    BALANCED = "balanced"


class QueryComplexity(str, Enum):
    """Classification of inquiry difficulty."""
    SIMPLE = "simple"       # Factoid, greetings, direct contact info
    NORMAL = "normal"       # Single-topic domain inquiry with standard RAG context
    COMPLEX = "complex"     # Multi-step synthesis, comparative evaluation, contract analysis


class CircuitState(str, Enum):
    """Circuit breaker operational states."""
    CLOSED = "closed"       # Normal operation — traffic passes
    OPEN = "open"           # Tripped — fails fast to fallback
    HALF_OPEN = "half_open" # Probe state — testing provider recovery


class ModelSpec(BaseModel):
    """Centralized metadata specification for a registered model."""
    id: str
    name: str
    provider: str
    context_window: int = 128000
    input_cost_per_1m: float = 0.15      # USD per 1M input tokens
    output_cost_per_1m: float = 0.60     # USD per 1M output tokens
    quality_score: float = 85.0          # 1-100 Benchmark quality & reasoning
    speed_score: float = 90.0            # 1-100 Output velocity (tokens/sec)
    reasoning_score: float = 80.0        # 1-100 Deep logic / multi-hop deduction
    availability_score: float = 99.9     # SLA uptime estimate
    supports_streaming: bool = True
    enabled: bool = True


class TenantLLMPolicy(BaseModel):
    """Tenant-specific model permissions, quotas, and preferences."""
    tenant_id: str
    default_routing_policy: RoutingPolicy = RoutingPolicy.BALANCED
    default_model: str = "openai/gpt-4o-mini"
    fallback_model: str = "mock/mock-model"
    allowed_models: List[str] = Field(default_factory=lambda: [
        "openai/gpt-4o-mini",
        "openai/gpt-4o",
        "anthropic/claude-3.5-sonnet",
        "google/gemini-2.0-flash",
        "deepseek/deepseek-r1",
        "meta-llama/llama-3.3-70b-instruct",
        "mock/mock-model",
    ])
    allowed_providers: List[str] = Field(default_factory=lambda: [
        "openrouter", "openai", "anthropic", "gemini", "ollama", "mock"
    ])
    daily_request_limit: int = 10000
    monthly_token_limit: int = 50000000
    monthly_budget_usd: float = 500.0
    max_concurrent_streams: int = 25


class RoutingDecision(BaseModel):
    """The resolved model selection decision produced by ModelRouter."""
    selected_model: str
    selected_provider: str
    policy: RoutingPolicy
    complexity: QueryComplexity
    reason: str
    score: float = 0.0
    fallback_models: List[str] = Field(default_factory=list)


class LLMRequest(BaseModel):
    """Normalized, provider-neutral LLM generation request."""
    tenant_id: str
    request_id: str
    conversation_id: Optional[str] = None
    messages: List[Dict[str, str]]
    system_prompt: Optional[str] = None
    temperature: float = 0.7
    max_tokens: int = 1024
    stream: bool = False
    task_type: str = "chat_rag"
    priority: str = "normal"
    routing_policy: Optional[RoutingPolicy] = None
    model_preference: Optional[str] = None
    
    # RAG Context Telemetry for intelligent routing
    retrieval_confidence: float = 1.0
    retrieved_chunks_count: int = 0
    context_token_count: int = 0
    requires_deep_reasoning: bool = False
    cache_hit: bool = False
    cache_type: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)

    # Direct provider override (skips router when set)
    provider_override: Optional[str] = None  # e.g. "gemini", "openai", "anthropic"
    llm_api_key: Optional[str] = None          # Per-chatbot API key override


class LLMResponse(BaseModel):
    """Normalized completion response produced by LLMGateway."""
    content: str
    model: str
    provider: str
    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0
    estimated_cost: float = 0.0
    latency_ms: float = 0.0
    ttft_ms: float = 0.0
    request_id: str
    provider_request_id: Optional[str] = None
    finish_reason: Optional[str] = "stop"
    routing_policy: str = "balanced"
    routing_reason: str = ""
    query_complexity: str = "normal"
    retry_count: int = 0
    fallback_used: bool = False
    cache_hit: bool = False
    metadata: Dict[str, Any] = Field(default_factory=dict)
