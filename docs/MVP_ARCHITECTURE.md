# PARS FORTUNA — MVP System Architecture Document
**Version:** `1.0.0-MVP`  
**Target Platform:** Multi-Tenant Enterprise Conversational RAG & Business Intelligence  
**Document Classification:** Technical Architecture & System Specification  
**Visual Artifacts:** [`Architectures/High-Level_Architecture.png`](../Architectures/High-Level_Architecture.png), [`Architectures/Low-Level_Architecture.png`](../Architectures/Low-Level_Architecture.png), [`Architectures/MULTI-LEVEL_CACHING_STRATEGY.png`](../Architectures/MULTI-LEVEL_CACHING_STRATEGY.png)

---

## Executive Summary

**PARS FORTUNA** is an enterprise-grade, configuration-driven, multi-tenant **Retrieval-Augmented Generation (RAG)** platform. It allows businesses to connect unstructured corporate documents (PDF, DOCX, Markdown, TXT) and autonomously generate grounded, hallucination-resistant, line-cited conversational AI assistants.

The architecture strictly adheres to three foundational tenets:
1. **Cryptographic Tenant Isolation**: Every query, vector point, relational entity, and cache key is scoped to `tenant_id` and `chatbot_id`.
2. **Multi-Tier Progressive Caching**: Sub-5ms exact match lookups, high-dimensional semantic search caching, and embedding vector memoization to minimize LLM inference costs and latency.
3. **Decoupled Provider Abstraction**: Dynamic switching across LLM providers (Google Gemini, OpenAI, Anthropic, Ollama) and embedding engines with per-chatbot API key injection and fallback resilience.

---

## 1. High-Level Architecture

The high-level architecture organizes the platform into six decoupled, horizontally scalable layers:

```mermaid
graph TB
    subgraph L1["1. Client Layer"]
        WA["Web Application (React / TS)"]
        CI["Chat Interface (SSE Stream)"]
        AD["Admin Dashboard (Fleet Mgmt)"]
        API_C["Developer / External API Clients"]
    end

    subgraph L2["2. API & Application Gateway (FastAPI)"]
        GW["API Gateway & Middleware Chain<br/>(Auth, Tenant Scoping, Rate Limiter)"]
        CO["Chat Orchestrator & Memory Manager"]
        CFG["Configuration Management"]
        KBM["Knowledge Base & Document Services"]
    end

    subgraph L3["3. RAG Processing & Retrieval Engine"]
        QP["Query Processor & Normalizer"]
        CM["Cache Manager (L1/L2/L3)"]
        HR["Hybrid Retrieval Engine<br/>(Dense Qdrant + Sparse PG BM25)"]
        RR["Reciprocal Rank Fusion (RRF) & Reranker"]
        CB["Context Builder & Citation Grounder"]
        LGW["LLM Gateway & Circuit Breakers"]
    end

    subgraph L4["4. Data & Infrastructure Layer"]
        PG[("PostgreSQL (NeonDB)<br/>Relational, History, BM25")]
        RD[("Redis<br/>L1 Cache, Vectors, Session State")]
        QD[("Qdrant Vector DB<br/>Dense Chunks, Semantic Cache")]
        OBJ[("MinIO Object Storage<br/>Raw Documents & Blobs")]
        Q_BG["Background Tasks / Ingestion Workers"]
    end

    subgraph L5["5. AI Provider Layer"]
        GEM["Google Gemini<br/>(gemini-3.6-flash, gemini-embedding-001)"]
        OAI["OpenAI<br/>(gpt-4o, text-embedding-3-small)"]
        ANT["Anthropic Claude<br/>(claude-3-5-sonnet)"]
        OLL["Ollama / Local BGE-M3"]
    end

    subgraph L6["6. Ingestion Pipeline"]
        IW["Ingestion Worker"]
        TE["Text Extraction & Parsing"]
        CK["Semantic & Recursive Chunking"]
        EMB["Vector Embedding Generation"]
    end

    %% Flow connections
    L1 -->|REST / SSE Streaming| GW
    GW --> CO
    GW --> CFG
    GW --> KBM
    CO --> QP
    QP --> CM
    CM -->|Cache Miss| HR
    HR --> RR
    RR --> CB
    CB --> LGW
    LGW --> L5
    KBM --> Q_BG
    Q_BG --> IW
    IW --> TE --> CK --> EMB --> QD
    TE --> OBJ
    CK --> PG
    CO --> PG
    CM --> RD
    CM --> QD
    HR --> QD
    HR --> PG
```

### Major System Layers & Responsibilities

| Layer | Component | Core Responsibility |
| :--- | :--- | :--- |
| **1. Client Layer** | Desktop / Web UI (`apps/desktop`) | Responsive user chat portal, tenant admin console, document upload manager, and real-time Server-Sent Events (SSE) token renderer. |
| **2. Application Layer** | FastAPI Backend (`apps/api`) | ASGI server handling authentication, tenant isolation middleware, input validation, conversation session state, and routing. |
| **3. RAG Processing Layer** | Orchestrator & Retrieval Core | Query normalization, multi-level cache evaluation, hybrid retrieval (dense + lexical), context assembly, and LLM prompt generation. |
| **4. Ingestion Pipeline** | Document Ingestion Worker | Background asynchronous text extraction (PDF, DOCX, TXT), boundary-aware chunking, batch vector generation, and indexing. |
| **5. Data & Storage Layer** | NeonDB, Qdrant, Redis, MinIO | Isolated persistence tiers for relational metadata, dense vector points, exact/semantic caches, and raw document object storage. |
| **6. AI Provider Layer** | Centralized LLM & Embedding Gateway | Pluggable adapters with per-chatbot API keys, dynamic model routing, circuit breaker retries, and fallback strategies. |

---

## 2. Low-Level Technical Architecture

The low-level architecture details the concrete services, modules, database schemas, and request lifecycles powering PARS FORTUNA.

### 2.1 Complete Chat Request Lifecycle (Low-Level Processing Steps)

```mermaid
sequenceDiagram
    autonumber
    actor User as Client / User
    participant GW as FastAPI Middleware
    participant Orch as Chat Orchestrator
    participant Cache as Cache Manager
    participant Emb as Embedding Provider
    participant Retr as Hybrid Retriever
    participant PG as PostgreSQL (NeonDB)
    participant QD as Qdrant Vector Engine
    participant LLM as LLM Gateway
    participant Stream as SSE Stream Handler

    User->>GW: POST /api/v1/chat (query, tenant_id, chatbot_id, conversation_id)
    GW->>GW: Validate Auth Token, Rate Limit, Inject TenantContext
    GW->>Orch: orchestrate_chat()
    Orch->>PG: Fetch Chatbot Configuration & Prompt Template
    Orch->>Orch: Normalize Query (trim, lowercase, punctuation strip)
    
    %% L1 Cache
    Orch->>Cache: L1 Exact Match Lookup (Redis)
    alt L1 Cache Hit (< 2ms)
        Cache-->>Orch: Return Cached Answer & Citations
        Orch->>Stream: Emit SSE message_start -> token (chunked) -> message_end
        Stream-->>User: Immediate Response (< 5ms)
    else L1 Cache Miss
        %% L3 Embedding Cache
        Orch->>Cache: L3 Query Vector Cache (Redis)
        alt L3 Hit
            Cache-->>Orch: Return Cached 768d/1024d Vector
        else L3 Miss
            Orch->>Emb: Compute Vector (Gemini / OpenAI / BGE-M3)
            Emb-->>Orch: Float Vector
            Orch->>Cache: Store Vector in Redis (TTL: 7 days)
        end

        %% L2 Semantic Cache
        Orch->>QD: L2 Semantic Search (Cosine Similarity >= 0.92)
        alt L2 Semantic Cache Hit (< 15ms)
            QD-->>Orch: Match Found (Cached Response)
            Orch->>Cache: Backfill L1 Redis Cache
            Orch->>Stream: Stream Cached Tokens
            Stream-->>User: Streaming Response (< 20ms)
        else L2 Semantic Miss (Execute Full RAG Pipeline)
            %% Retrieval Flow
            par Dense Retrieval
                Orch->>QD: Search Top-K Vector Chunks (tenant_id filter)
                QD-->>Retr: Dense Candidates (Scores: Cosine)
            and Lexical Retrieval
                Orch->>PG: Search Top-K BM25 / ts_vector Chunks
                PG-->>Retr: Lexical Candidates (Scores: Rank)
            end
            Retr->>Retr: Reciprocal Rank Fusion (RRF: k=60)
            Retr->>Retr: Deduplicate & Context Budget Window Allocation
            
            %% Prompt Assembly
            Orch->>PG: Fetch Conversation Turn History (sliding window: 5 turns)
            Orch->>Orch: Assemble Prompt (System Prompt + Untrusted Context + History)
            
            %% LLM Generation
            Orch->>LLM: Stream Inference (Gemini 3.6-flash / OpenAI / Claude)
            loop Streaming Tokens
                LLM-->>Orch: Token Chunk
                Orch->>Stream: SSE Event: "token"
                Stream-->>User: Real-time Token Render
            end
            
            %% Post-Generation Persistence
            par Cache Write-Back
                Orch->>Cache: Write L1 Exact Key (Redis, TTL: 1h)
                Orch->>QD: Write L2 Semantic Vector Entry (Qdrant, TTL: 24h)
            and Relational Persistence
                Orch->>PG: Persist User Query & Bot Response into `messages`
                Orch->>PG: Update Conversation `message_count` and timestamps
            end
            Orch->>Stream: SSE Event: "message_end" (telemetry, TTFT, cost)
            Stream-->>User: Stream Finished
        end
    end
```

### 2.2 Core Modules & File Breakdown

```
apps/api/app/
├── api/v1/
│   ├── chat.py             # Chat completions & SSE streaming endpoint
│   ├── chatbots.py         # Chatbot CRUD, model selection, embedding keys
│   ├── documents.py        # Upload, parsing, chunk inspection
│   ├── knowledge_bases.py  # Knowledge base partition administration
│   ├── conversations.py    # Conversation threads & message history
│   ├── cache.py            # Cache invalidation & metric statistics
│   └── tenants.py          # Tenant API key provisioning & quota control
├── domain/
│   ├── models.py           # SQLAlchemy entities (Tenants, Chatbots, Documents)
│   └── schemas.py          # Pydantic V2 DTOs and request validators
├── services/
│   ├── chunking.py         # Recursive, sentence, markdown & fixed chunkers
│   ├── document_service.py # Ingestion orchestrator & file validation
│   ├── embedding_cache.py  # Redis-backed vector memoization
│   ├── embedding_provider.py# Gemini, OpenAI, and BAAI/BGE-M3 adapters
│   ├── embedding_service.py# Qdrant upsert & collection index managers
│   ├── response_cache.py   # L1 exact and L2 semantic response caches
│   ├── retrieval/
│   │   ├── hybrid_retriever.py  # RRF dense + sparse fusion
│   │   ├── vector_retriever.py  # Qdrant tenant-scoped similarity search
│   │   ├── keyword_retriever.py # PostgreSQL full-text search (ts_query)
│   │   └── context_builder.py   # Token budget trimming & citation grounding
│   └── llm/
│       ├── gateway.py      # Circuit breakers, fallbacks, quota management
│       ├── orchestrator.py # Core RAG state machine
│       ├── providers.py    # Google Gemini REST, OpenAI, Anthropic adapters
│       └── registry.py     # Model catalog (gemini-3.6-flash, gpt-4o, etc.)
```

---

## 3. Multi-Level Caching Strategy

The multi-level caching system reduces latency, minimizes API expenses, and prevents rate-limit saturation across foundation model providers.

```mermaid
graph TD
    Query["Incoming User Query<br/>'How do I update my billing email?'"] --> Norm["Normalization & Hashing<br/>SHA-256(tenant_id + bot_id + cfg_version + query)"]
    
    Norm --> L1{"L1: Exact Match Cache<br/>(Redis Key-Value)"}
    L1 -- "HIT (< 2ms)" --> Ret1["Return Cached Answer<br/>Zero LLM Tokens Consumed"]
    
    L1 -- "MISS" --> L3{"L3: Embedding Cache<br/>(Redis Vector Cache)"}
    L3 -- "HIT (< 1ms)" --> Vec["Retrieve Cached Vector<br/>(Skip Embedding API call)"]
    L3 -- "MISS" --> CallEmb["Call Embedding API<br/>(Gemini / OpenAI / Local)"]
    CallEmb --> StoreVec["Store Vector in Redis<br/>(TTL: 7 Days)"]
    StoreVec --> Vec
    
    Vec --> L2{"L2: Semantic Cache<br/>(Qdrant Cosine Similarity >= 0.92)"}
    L2 -- "HIT (< 15ms)" --> Ret2["Return Semantically Matched Answer<br/>Zero LLM Tokens Consumed"]
    Ret2 --> WriteL1["Backfill L1 Exact Cache"]
    
    L2 -- "MISS" --> RAG["Full RAG Pipeline<br/>Hybrid Retrieval + Prompt + LLM Inference"]
    RAG --> WriteBack["Cache Write-Back: Populate L1, L2, and Relational DB"]
    WriteBack --> Ret3["Stream Fresh Answer to User"]
```

### 3.1 Cache Level Specifications

| Tier | Cache Level | Technology | Key / Query Structure | TTL | Hit Latency | Miss Penalty |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **L1** | **Exact Response Cache** | Redis | `answer:{tenant_id}:{bot_id}:cfg:{version}:{model}:{query_hash}` | 1 Hour | `< 2 ms` | Negligible (`~1 ms`) |
| **L2** | **Semantic Response Cache** | Qdrant | Dense vector search within tenant partition with cosine similarity threshold $\ge 0.92$ | 24 Hours | `< 15 ms` | Vector query time (`~10 ms`) |
| **L3** | **Embedding Vector Cache** | Redis | `embedding:{provider}:{model}:{version}:{text_hash}` | 7 Days | `< 1 ms` | Saves 100–300 ms API roundtrip |

### 3.2 Cache Invalidation & Versioning Model

Rather than executing costly pattern-based deletions across millions of distributed Redis keys (`SCAN` / `DEL`), PARS FORTUNA uses **configuration version tagging**:

1. **Chatbot Configuration Bump**: Every chatbot entity stores `config_version` (integer). Updating prompts, temperature, or retrieval parameters increments `config_version++`. Old cache entries naturally expire via TTL without stale cross-talk.
2. **Knowledge Base Updates**: When documents are added, deleted, or re-indexed, the knowledge base's `kb_version` increments, instantly invalidating prior semantic matches for that chatbot.
3. **Explicit Invalidation Endpoint**: Administrators can purge specific cache partitions via `POST /api/v1/cache/clear` scoped strictly by `tenant_id` and `chatbot_id`.

---

## 4. Multi-Tenant Knowledge Ingestion & Indexing Pipeline

```mermaid
graph LR
    subgraph Upload["1. Upload & Storage"]
        DocFile["Document (PDF, DOCX, TXT)"] --> MinIO["MinIO Object Storage<br/>(Bucket: rag-documents)"]
        MinIO --> PGDoc["PostgreSQL Record<br/>(Status: PENDING)"]
    end

    subgraph Processing["2. Text Extraction & Chunking"]
        PGDoc --> Parse["Format Parser & Text Extractor"]
        Parse --> Clean["Text Normalization & Cleanser"]
        Clean --> Chunk{"Chunking Strategy<br/>- Recursive (512 char)<br/>- Sentence (256 char)<br/>- Markdown (1024 char)"}
    end

    subgraph Indexing["3. Hybrid Indexing"]
        Chunk --> PGChunks["PostgreSQL `document_chunks`<br/>(Store Text, Page #, BM25 Index)"]
        Chunk --> BatchEmb["Batch Embedding Provider<br/>(Gemini / OpenAI / BGE-M3)"]
        BatchEmb --> QdrantUpsert["Qdrant Point Upsert<br/>Payload: {tenant_id, bot_id, chunk_id}"]
    end

    QdrantUpsert --> Complete["PostgreSQL Status: READY"]
```

### Chunking Strategies Matrix

- **`recursive`** *(Default)*: Splits hierarchically on `\n\n`, `\n`, `.` with a 50-character overlap. Best for general enterprise documentation, whitepapers, and reports.
- **`sentence`**: Splits on natural language sentence boundaries (`.`, `!`, `?`). Best for conversational transcripts and FAQ question-answer pairs.
- **`markdown`**: Retains Markdown header hierarchy (`#`, `##`, code blocks). Best for technical guides, developer documentation, and API references.
- **`fixed`**: Fixed-width character windows. Best for structured telemetry logs and fixed-length records.

---

## 5. Security, Multi-Tenancy & Cryptographic Boundaries

```mermaid
graph TD
    Request["Incoming Client Request"] --> Auth["Auth Barrier: Bearer Token / API Key Validation"]
    Auth --> TenantContext["Inject Request TenantContext<br/>(tenant_id, permissions, limits)"]
    
    subgraph Boundaries["Strict Tenant Isolation Enforcements"]
        TenantContext --> DBIsolation["PostgreSQL Row-Level Scoping:<br/>WHERE tenant_id = :tenant_id"]
        TenantContext --> QdrantIsolation["Qdrant Payload Filtering:<br/>Filter: { key: 'tenant_id', match: { value: tenant_id } }"]
        TenantContext --> RedisIsolation["Redis Namespaced Keys:<br/>prefix:{tenant_id}:{chatbot_id}:..."]
        TenantContext --> MinIOIsolation["MinIO Bucket Prefixing:<br/>/tenants/{tenant_id}/docs/{doc_id}"]
    end
```

1. **Zero Cross-Tenant Leakage**: All database queries are parameterized with `tenant_id` at the repository layer. Direct queries lacking `tenant_id` are rejected by validation middleware.
2. **Server-Side API Key Vault**: Foundation model provider keys are encrypted and stored server-side or passed securely per-chatbot via the admin console; client browsers never receive raw provider keys.
3. **Prompt Injection Hardening**: Context retrieved from documents is encapsulated in delimiters (`<context>` ... `</context>`) and labeled as **untrusted data** within the system prompt to mitigate indirect prompt injection attacks.

---

## 6. MVP Scope vs. Production Scale Roadmap

| Feature / Subsystem | MVP Implementation (Current) | Production Scaling (Roadmap) |
| :--- | :--- | :--- |
| **API Server** | FastAPI (Single / Multi Uvicorn workers) | Kubernetes Cluster with Horizontal Pod Autoscaler (HPA) |
| **Relational DB** | PostgreSQL (NeonDB Serverless) | Multi-AZ PostgreSQL with read-replicas & PgBouncer pooling |
| **Vector Engine** | Qdrant (Single instance / Docker) | Distributed Qdrant Cluster with Raft consensus & sharding |
| **Job Queue** | FastAPI BackgroundTasks / AsyncIO Tasks | Celery / Temporal with Redis/RabbitMQ persistent message brokers |
| **Caching Tier** | Standalone Redis (Aioredis) | Redis Cluster with Sentinel high-availability and read-replicas |
| **LLM Gateway** | Built-in provider adapters (Gemini, OpenAI, Claude) | LiteLLM / Kong AI Gateway with distributed token bucket quotas |
| **Document Ingestion** | In-process document parser (`pypdf`, `python-docx`) | Dedicated Docling / Unstructured.io microservice container |

---

## 7. Operational Verification & Health Monitoring

The platform includes embedded operational endpoints for continuous health validation:

- **System Health**: `GET /api/v1/health`
  - Validates active connections to PostgreSQL, Qdrant, and Redis.
- **Cache Telemetry**: `GET /api/v1/cache/stats`
  - Reports real-time L1/L2 cache hit ratios, total queries served, and estimated token cost savings.
- **Model Registry Status**: `GET /api/v1/chatbots/models/available`
  - Lists enabled LLM models, default parameters, and active provider credentials.
