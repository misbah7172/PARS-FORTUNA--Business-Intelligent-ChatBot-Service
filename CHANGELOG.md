# Changelog — PARS FORTUNA

All notable changes to the **PARS FORTUNA — Configurable RAG System & AI Business Intelligence Chatbot Platform** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [v1.0.0] — 2026-11-24 — FORTUNA v1.0 PUBLICA (Official Production Release)

The first major production release of the **PARS FORTUNA** multi-tenant enterprise RAG chatbot ecosystem.

### Highlights & Architecture Summary

- **Multi-Tenant SaaS Foundation**: Complete isolation across business organizations, dedicated API keys, groundable knowledge bases, and custom system prompts.
- **Hybrid Retrieval Engine**: Vector semantic search (Qdrant) combined with BM25 keyword matching via Reciprocal Rank Fusion (RRF) and neural/heuristic cross-scoring rerankers.
- **Multi-Tier Latency Caching**: Sub-15ms responses via L1 Exact Cache (SHA-256 query hashing) and L2 Semantic Cache (cosine similarity indexing over recent vectors).
- **Universal LLM Gateway**: Plug-and-play multi-provider orchestration (OpenRouter, Gemini, OpenAI, Anthropic, Ollama, and Mock) with automatic complexity routing and circuit breaker failover.
- **Real-Time Streaming**: Low-latency Server-Sent Events (SSE) streaming engine with token animations and WebSocket support.
- **Zero-Dependency Embeddable Widget**: Lightweight (<9KB) `embed.js` script and responsive iframe application (`apps/chat`) with brand color theming and floating greeting teasers.
- **Enterprise Client Portal**: Dark neon administrative dashboard (`apps/client-portal`) with Firebase Auth (SSO), live telemetry analytics, billing calculations, and embed snippet generator.
- **Native Desktop Administrative Suite**: High-performance Tauri v2 desktop application (`apps/desktop`) with Recharts telemetry, route code-splitting, and native OS integration.
- **Production Container Topology**: Multi-stage Dockerfiles (`apps/api`, `apps/client-portal`, `apps/chat`), Nginx SPA serving, healthcheck probes, and Docker Compose orchestration.
- **Comprehensive Quality Assurance**: 42 automated tests spanning unit, integration, and end-to-end RAG pipelines with 100% pass rate.

---

### Detailed Features by Subsystem

#### 1. FastAPI Backend (`apps/api`)
- **Document Ingestion Pipeline (Phase D)**: Multi-format parsing (PDF, DOCX, CSV, TXT, HTML) with `pdfplumber` tabular markdown extraction, recursive chunking with token overlap, and MinIO S3 object storage.
- **Embedding Subsystem (Phase E)**: Unified embedding provider abstraction (Gemini `text-embedding-004`, HuggingFace `BAAI/bge-m3`, OpenAI, Mock) with Redis vector cache and Qdrant vector indexing.
- **Retrieval & Reranking Engine (Phase F)**: Hybrid reciprocal rank fusion (RRF) scoring with local cross-scorer and Cohere API reranking fallback.
- **LLM Gateway & Chat Orchestrator (Phase G)**: Multi-turn conversation management with sliding context window, tenant-level grounding guards, citation metadata tagging, and streaming SSE adapters.
- **Multi-Tier Response Cache (Phase H)**: In-memory and Redis-backed response caching with configurable TTL and semantic similarity thresholds (default: 0.92).
- **RAG Evaluation Suite (Phase I)**: Automated dataset benchmarking with retrieval precision, recall, answer relevance, and groundedness metrics.
- **Security & At-Rest Encryption**: Transparent AES-256-GCM symmetric encryption for tenant API keys and model provider credentials with safe secret masking (`AIza••••••••-key`).
- **Telemetry & Metering Ledger**: Token-level usage ledger tracking prompt tokens, completion tokens, estimated USD cost, and monthly spend aggregation.
- **Production Hardening (Phase K)**: Token-bucket IP rate limiting (100 req/min), structured JSON request logging, security headers (HSTS, CSP, X-Frame-Options), and root `/health` liveness + `/api/v1/health` readiness probes.

#### 2. Client Web Portal (`apps/client-portal`)
- **Interactive Landing Page**: Modern dark-first design with pure neon accents (`#ccff00`), interactive 3D isometric wave graphic, letter-scramble hero decryption, and native SVG architecture flows.
- **Client Organization Console**: Real-time tenant management, dynamic API key generation, knowledge base binding, and support ticket desk.
- **Self-Serve Embed Generator Modal**: 1-click HTML snippet generation with interactive position selector, 6 brand color presets, custom color picker, and floating greeting teaser inputs.
- **Usage & Billing Hub**: Real-time compute metric cards, token consumption telemetry, invoice breakdowns, and subscription tier upgrades.

#### 3. Embeddable Chat Widget (`apps/chat`)
- **Zero-Dependency Loader (`public/embed.js`)**: Dynamic DOM injector with custom launcher badge, auto-open popout timers, and greeting teaser balloons.
- **Responsive Embed App**: Tailwind v4 `@theme` integration with `--color-primary: var(--primary-accent, #ccff00)` for dynamic whitelabel theme shifting via URL query parameters.
- **Chunked Bundle**: Optimized with Rollup manual chunks (`vendor-react`, `vendor-icons`), minified via esbuild for rapid CDN distribution.

#### 4. Native Desktop Client (`apps/desktop`)
- **Tauri v2 Desktop Shell**: Cross-platform desktop client powered by Rust (`appsdesktop_lib`) and Windows WebView2.
- **Modular Frontend Architecture**: Lazy-loaded routes (`TenantManager`, `ChatbotList`, `KnowledgeBaseList`, `EvaluationView`, `AnalyticsDashboard`, `ChatView`).
- **Dynamic API Resolution**: Flexible runtime base URL detection (`VITE_API_URL` / `VITE_API_BASE_URL`) for zero-config switching between local, dockerized, and cloud backends.

#### 5. DevOps & Infrastructure
- **`docker-compose.yml`**: Production topology linking Redis 7, Qdrant 1.13, MinIO, FastAPI Backend, Client Portal, and Chat Widget on isolated `rag-network`.
- **Offline Postgres Profile**: Support for `--profile local-db` providing local PostgreSQL 16 container for completely offline deployments.
- **Multi-Stage Dockerfiles**: Lean images with non-root security compliance, Nginx SPA routing, and container health checks.
- **Cloud Fallbacks**: Seamless zero-docker configuration options for NeonDB (serverless Postgres), Upstash (serverless Redis), Qdrant Cloud, and AWS S3/Cloudflare R2.

---

### Automated Test Coverage
- **Suite**: 42 automated tests executed via `pytest`
- **Pass Rate**: 100% (42 passed)
- **Covered Domains**:
  - `test_caching.py` (L1 exact & L2 semantic cache verification)
  - `test_document_loaders.py` (PDF, DOCX, CSV, HTML, TXT parsing & tables)
  - `test_e2e_chat_retrieval.py` (Full RAG flow, SSE streaming, grounding guards)
  - `test_infrastructure.py` (Qdrant, Redis, MinIO, Upstash TLS, liveness/readiness probes)
  - `test_llm_gateway.py` (Model router, quota enforcement, circuit breakers)
  - `test_retrieval.py` (RRF fusion, exact phrase bonus, local reranker)
  - `test_security.py` (Encryption cycle, idempotency, secret masking)
  - `test_tenants_billing.py` (Telemetry usage aggregation, monthly spend)
