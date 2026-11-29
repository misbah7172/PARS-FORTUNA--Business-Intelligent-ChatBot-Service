# PARS FORTUNA
### Enterprise Multi-Tenant AI Business Intelligence & Conversational RAG Platform
**Codename:** `FORTUNA v1.0 PUBLICA`  
📖 **Architecture Documentation:** [MVP System Architecture Specification](docs/MVP_ARCHITECTURE.md)  
🚀 **Startup & Run Guide:** [Step-by-Step Application Startup Guide](docs/STARTUP_AND_RUN_GUIDE.md)

---

## Executive Overview

**PARS FORTUNA** is an enterprise-grade, API-first **Retrieval-Augmented Generation (RAG) and Business Intelligence platform**. Built for modern enterprises, SaaS providers, and high-growth organizations, PARS FORTUNA empowers businesses to transform distributed, unstructured corporate knowledge bases into autonomous, highly accurate, and grounded conversational AI agents.

Each business operates within an isolated cryptographic tenant partition, ensuring that enterprise knowledge bases, conversation sessions, semantic caches, vector embeddings, access credentials, and model configurations remain strictly quarantined.

```
                  +-------------------------------------------------------------+
                  |                      BUSINESS CLIENTS                       |
                  |     Enterprise Web Apps • Customer Portals • Desktop Suites |
                  +------------------------------+------------------------------+
                                                 | Bearer API Key Auth
                                                 v
                  +-------------------------------------------------------------+
                  |                   API GATEWAY & AUTH ROUTER                 |
                  |         Tenant Partitioning • Rate Limits • Concurrency     |
                  +------------------------------+------------------------------+
                                                 |
                                                 v
                  +-------------------------------------------------------------+
                  |                   PARS FORTUNA RAG ENGINE                   |
                  |  ┌───────────────────────────────────────────────────────┐  |
                  |  │      Progressive Multi-Tier Response Caching          │  |
                  |  │      L1: In-Memory Exact Match Cache (Redis)          │  |
                  |  │      L2: High-Dimensional Semantic Cache (Qdrant)     │  |
                  |  └───────────────────────────┬───────────────────────────┘  |
                  |                              │ (On Cache Miss)              |
                  |  ┌───────────────────────────v───────────────────────────┐  |
                  |  │          Hybrid Retrieval & Context Builder           │  |
                  |  │   Dense Neural Search (BGE-M3) + Sparse BM25 Keyword  │  |
                  |  │   Reciprocal Rank Fusion (RRF) & Citation Grounding   │  |
                  |  └───────────────────────────┬───────────────────────────┘  |
                  +------------------------------+------------------------------+
                                                 |
                                                 v
                  +-------------------------------------------------------------+
                  |                  CENTRALIZED LLM GATEWAY                    |
                  |   Model Registry • Query Complexity Classifier • Quotas     |
                  |   Intelligent Router (Cost, Quality, Latency, Balanced)     |
                  |   Circuit Breakers • Exponential Retries • Multi-Fallback   |
                  +------------------------------+------------------------------+
                                                 |
                                                 v
                  +-------------------------------------------------------------+
                  |                     PROVIDER ADAPTERS                       |
                  |    OpenRouter • Anthropic • OpenAI • Gemini • DeepSeek      |
                  +-------------------------------------------------------------+
```

---

## Core Services & Architectural Subsystems

### 1. Multi-Tenant Knowledge Ingestion & Indexing Engine
PARS FORTUNA provides a scalable document processing pipeline designed to ingest, normalize, and index complex enterprise documentation into high-dimensional vector representations:
* **Multi-Format Parsing**: Ingests PDFs, DOCX documents, Markdown, plain text files, structured CSVs, and FAQ datasets.
* **Semantic Chunking**: Context-preserving sliding-window chunking with boundary awareness to prevent semantic fragmentation.
* **Hybrid Vector Embeddings**: Utilizes dense 1024-dimensional BGE-M3 neural embeddings paired with sparse lexical token representations.
* **Isolated Vector Partitions**: Dedicated tenant collection partitions in Qdrant, guaranteeing complete physical and logical segregation of vector indices.

### 2. Hybrid Grounded Retrieval & Citation Grounding
To eliminate hallucinations and ensure verifiable enterprise responses, the retrieval pipeline leverages dual-engine search synthesis:
* **Reciprocal Rank Fusion (RRF)**: Combines dense cosine similarity matching with sparse BM25 keyword scoring using configurable mathematical weighting.
* **Line-Level Citations**: Maps every generated answer chunk directly back to its source document, chunk index, page number, and relevance confidence score.
* **Context Budget Allocation**: Dynamically calculates token density to fit maximal relevant information within the target model's context window.

### 3. Multi-Tier Progressive Response Caching
To minimize API operational overhead and deliver sub-millisecond latencies, PARS FORTUNA incorporates progressive multi-tier caching:
* **L1 Exact Match Cache (Redis)**: Instant $O(1)$ lookup for recurring queries, returning verified responses in under 5ms.
* **L2 Semantic Distance Cache (Qdrant)**: Evaluates semantic cosine proximity, identifying previously answered queries with equivalent intent.
* **Zero-Token Progressive Streaming**: Progressively streams cached responses at zero LLM token consumption, significantly reducing infrastructure costs while delivering real-time response fluidity.

### 4. Multi-Tenant LLM Gateway & Intelligent Model Router
A centralized, provider-neutral LLM Gateway decouples the RAG engine from upstream foundation model providers:
* **Intelligent Routing Strategies**:
  * **Cost-Optimized**: Routes queries to the most economical model satisfying context constraints.
  * **Quality-Optimized**: Directs complex inquiries to state-of-the-art reasoning models.
  * **Latency-Optimized**: Directs requests to high-throughput, low-TTFT model endpoints.
  * **Balanced Scoring**: Dynamic multi-objective optimization balancing quality benchmarks, generation velocity, service availability, and token costs.
* **Query Complexity Classifier**: Automatically categorizes inquiries as `SIMPLE`, `NORMAL`, or `COMPLEX` using linguistic intent analysis, RAG context density, and retrieval confidence metrics.
* **Resilience & Fault Tolerance**: Provider health tracking with a 3-state Circuit Breaker (`CLOSED`, `OPEN`, `HALF_OPEN`), jittered exponential backoff retries, and multi-tier model fallback sequences.

### 5. Production-Grade Server-Sent Events (SSE) Streaming
PARS FORTUNA features a dedicated real-time token streaming gateway:
* **Structured Event Protocol**: Emits typed event envelopes (`message_start`, `retrieval_start`, `retrieval_complete`, `source`, `generation_start`, `token`, `generation_complete`, `message_end`, `error`).
* **Telemetry & Metrics**: Real-time measurement and emission of Time to First Token (TTFT), total latency, and exact token counts.
* **Client Disconnect Handling**: Immediate server-side stream cancellation upon client disconnect, eliminating orphaned generation compute cycles.

### 6. Enterprise Tenant Policy & Quota Management
Enforces strict multi-tenant governance across all platform operations:
* **Model Authorization Control**: Restricts tenant access strictly to authorized model tiers configured by platform administrators.
* **Budget & Token Limits**: Pre-flight enforcement of monthly token consumption caps, monthly USD expenditure limits, and daily request quotas.
* **Concurrency Semaphores**: Protects system throughput by limiting simultaneous open streams per tenant partition.
* **Usage & Cost Ledger**: Comprehensive database persistence of generation telemetry, latency metrics, and computed USD expenditures per conversation turn.

### 7. Unified Executive Client Portal & Control Plane
An interface tailored for enterprise operators, business administrators, and developers:
* **Fleet Management**: Monitor, configure, and persona-brand fleet chatbots with custom system prompts, temperature controls, and retrieval strategies.
* **Knowledge Base Central**: Live indexing monitor, document processing telemetry, and vector partition inspection.
* **Developer SDK Credentials**: Tenant API key lifecycle management, bearer token generation, and native integration code snippets for Python, Node.js, and React.
* **Enterprise Support & Ticketing Desk**: Integrated real-time customer support messaging threads with status workflows and priority handling.
* **Observability Dashboard**: High-level telemetry covering active sessions, grounded accuracy ratios, cache hit rates, and monthly spend analytics.

---

## Security & Compliance Architecture

* **Cryptographic Tenant Isolation**: Strict tenant scoping across all relational tables, vector spaces, cache keys, and file object stores.
* **Server-Side Credential Vault**: Foundation model provider keys (OpenRouter, OpenAI, Anthropic, Gemini) remain strictly confined to the backend and are never exposed to business clients.
* **Protected Tenant Context**: `tenant_id` is resolved exclusively through verified cryptographic server-side authentication (Bearer tokens and API keys), preventing cross-tenant spoofing.
* **Zero Log Secret Exposure**: Structured logging filters prevent access keys, private prompts, or sensitive business context from leaking into operational logs.

---

## Platform Technology Matrix

| Layer | Technologies & Frameworks |
| :--- | :--- |
| **API Core & Gateway** | FastAPI, Python AsyncIO, Uvicorn, Pydantic V2 |
| **Relational Storage** | PostgreSQL (NeonDB), Async SQLAlchemy 2.0 |
| **Vector Engine** | Qdrant Vector Database (Cosine & Dot Product Indices) |
| **Caching Layer** | Redis (aioredis), In-Memory Key-Value & Semantic Store |
| **Object Storage** | MinIO / S3 Compatible Object Store |
| **Embedding Models** | BAAI/BGE-M3 Multi-Lingual Hybrid (Dense 1024-d + Sparse Lexical) |
| **LLM Gateway** | OpenRouter, OpenAI, Anthropic Claude, Google Gemini, DeepSeek, Meta Llama |
| **Client Portal** | React, TypeScript, Vite, Tailwind CSS, Lucide Icons |

---

## Enterprise Licensing & Distribution

**PARS FORTUNA** is proprietary enterprise software developed for scalable business intelligence, contextual retrieval automation, and secure AI knowledge deployment.

*Copyright &copy; 2026 PARS FORTUNA. All rights reserved.*
