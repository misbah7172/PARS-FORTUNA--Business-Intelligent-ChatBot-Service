# PARS FORTUNA — Full System Configuration & Operations Guide

**Product Version:** `v1.0.0 (FORTUNA PUBLICA)`  
**Target Environment:** Local Development / Docker Production  
**Core Components:** FastAPI (ASGI), PostgreSQL (NeonDB), Qdrant Vector Engine, Redis Cache, MinIO Storage, Vite/React Desktop  

---

## 1. System Architecture & Component Landscape

PARS FORTUNA is a decoupled, cloud-native RAG orchestration platform. The architecture separates ingestion, caching, vector search, and LLM inference into isolated, highly scalable modules.

```
                           ┌────────────────────────────────────────────────────────┐
                           │                    Client Interfaces                   │
                           │  - Desktop App (Vite/React)    - External API Clients │
                           └──────────────────────────┬─────────────────────────────┘
                                                      │ HTTP / REST / SSE
                                                      ▼
                           ┌────────────────────────────────────────────────────────┐
                           │              FastAPI Application Server                │
                           │  - Rate Limiter (Sliding Window: 100 req/min)          │
                           │  - Multi-Tenant Middleware                             │
                           │  - RAG Orchestrator                                    │
                           └──────┬────────────┬────────────┬────────────┬──────────┘
                                  │            │            │            │
             ┌────────────────────┘            │            │            └────────────────────┐
             ▼                                 ▼            ▼                                 ▼
┌─────────────────────────┐       ┌────────────────┐  ┌───────────────┐       ┌───────────────────────┐
│       PostgreSQL        │       │  Qdrant Engine │  │  Redis Cache  │       │     MinIO Storage     │
│  - Relational Metadata  │       │  - 1024d Dense │  │  - L1 Exact   │       │  - Raw Documents      │
│  - Conversations        │       │    Vectors     │  │  - L3 Vector  │       │    (PDF, DOCX, TXT)   │
│  - BM25 Full-Text Search│       │  - L2 Semantic │  │    Cache      │       │  - Bucket:            │
│  - Tenant Isolation     │       │    Cache       │  │  - TTL Window │       │    `rag-documents`    │
└─────────────────────────┘       └────────────────┘  └───────────────┘       └───────────────────────┘
```

---

## 2. Environment Variables Reference Matrix (`.env`)

All configurable settings are declared in the root `.env` file and validated at startup by Pydantic:

### 2.1 Database & Infrastructure Settings
| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | String | `postgresql+asyncpg://...` | Async PostgreSQL connection string with `asyncpg` driver |
| `DATABASE_URL_SYNC` | String | `postgresql://...` | Synchronous connection string for Alembic schema migrations |
| `QDRANT_HOST` | String | `localhost` | Qdrant vector database host |
| `QDRANT_PORT` | Integer | `6333` | Qdrant HTTP REST API port |
| `QDRANT_GRPC_PORT` | Integer | `6334` | Qdrant gRPC high-throughput port |
| `REDIS_URL` | String | `redis://localhost:6379/0` | Redis cache connection URI |
| `MINIO_ENDPOINT` | String | `localhost:9000` | MinIO S3-compatible storage endpoint |
| `MINIO_ACCESS_KEY` | String | `minioadmin` | MinIO root access key |
| `MINIO_SECRET_KEY` | String | `minioadmin` | MinIO root secret key |
| `MINIO_BUCKET` | String | `rag-documents` | Default object storage bucket for uploaded documents |
| `MINIO_SECURE` | Boolean | `false` | Set to `true` when terminating SSL on MinIO |

### 2.2 LLM & Embedding Settings
| Variable | Type | Default | Options | Description |
| :--- | :--- | :--- | :--- | :--- |
| `LLM_PROVIDER` | String | `mock` | `mock`, `openai`, `gemini`, `anthropic`, `ollama` | Default LLM generation provider |
| `LLM_MODEL` | String | `gpt-4o-mini` | Model ID (e.g. `gpt-4o`, `gemini-1.5-pro`) | Default model name for the provider |
| `OPENAI_API_KEY` | String | `None` | `sk-...` | OpenAI API secret key |
| `GOOGLE_API_KEY` | String | `None` | `AIza...` | Google Gemini API key |
| `ANTHROPIC_API_KEY` | String | `None` | `sk-ant-...` | Anthropic Claude API key |
| `OLLAMA_URL` | String | `http://localhost:11434` | HTTP URI | Base URL for local Ollama daemon |
| `EMBEDDING_PROVIDER` | String | `stub` | `stub`, `local`, `openai` | Embedding model engine |
| `EMBEDDING_MODEL` | String | `BAAI/bge-m3` | `BAAI/bge-m3`, `text-embedding-3-small` | Embedding model identifier |

### 2.3 Multi-Level Cache Settings
| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `CACHE_EXACT_TTL` | Integer | `3600` | L1 exact string cache lifespan in seconds (1 hour) |
| `CACHE_SEMANTIC_THRESHOLD` | Float | `0.92` | L2 vector cosine similarity threshold to trigger cache hit |
| `CACHE_SEMANTIC_TTL` | Integer | `86400` | L2 semantic cache lifespan in seconds (24 hours) |

---

## 3. Infrastructure & Backing Services Setup

### 3.1 Docker Compose Startup
Start the core storage and caching engines:

```bash
docker compose up -d
```

Verify running containers:
- `rag-qdrant` on port `6333`
- `rag-redis` on port `6379`
- `rag-minio` on port `9000` (API) & `9001` (Console)

---

## 4. Multi-Level Caching Configuration

PARS FORTUNA employs a 3-layer tiered caching architecture to achieve sub-10ms response times for recurring or semantically equivalent questions:

```
User Query: "How do I reset my account password?"
     │
     ▼
[Layer 1: Exact Response Cache (Redis)]
  - Key: SHA-256(tenant_id + chatbot_id + normalized_query)
  - Hit: Returns cached JSON response (< 2ms)
  - Miss: Proceeds to Layer 2
     │
     ▼
[Layer 2: Semantic Response Cache (Qdrant `response_cache` collection)]
  - Evaluates Cosine Similarity of query embedding against cached historical queries
  - Hit (Cosine >= 0.92): Returns associated cached answer (< 15ms)
  - Miss: Proceeds to Layer 3
     │
     ▼
[Layer 3: Embedding Vector Cache (Redis)]
  - Key: SHA-256(embedding_model + query_text)
  - Hit: Reuses cached 1024-dimension float vector without re-running transformer model
  - Miss: Computes vector and stores in Redis
     │
     ▼
[RAG Retrieval & LLM Generation Pipeline]
```

---

## 5. Ingestion & Document Chunking Strategies

When creating a Knowledge Base, select the appropriate chunking strategy based on your document structure:

| Strategy | Token / Char Window | Best Suited For | Splitting Method |
| :--- | :--- | :--- | :--- |
| `recursive` | 512 chars (Overlap: 50) | Technical manuals, business reports | Recursively evaluates `\n\n`, `\n`, `.` to preserve paragraph semantics |
| `sentence` | 256 chars (Overlap: 30) | FAQs, dialog transcripts, short notes | Natural language sentence boundaries (`.`, `!`, `?`) |
| `markdown` | 1024 chars (Overlap: 100) | Markdown documentation, READMEs | Preserves Markdown header hierarchy (`#`, `##`, `###`) |
| `fixed` | 500 chars (Overlap: 50) | Uniform unstructured raw text logs | Fixed sliding character window |

---

## 6. LLM Provider Setup & Configuration

### 6.1 OpenAI Setup
In `.env`:
```ini
LLM_PROVIDER=openai
LLM_MODEL=gpt-4o-mini
OPENAI_API_KEY=sk-proj-your-openai-api-key
```

### 6.2 Google Gemini Setup
In `.env`:
```ini
LLM_PROVIDER=gemini
LLM_MODEL=gemini-1.5-flash
GOOGLE_API_KEY=AIzaSyYourGoogleGeminiApiKey
```

### 6.3 Anthropic Claude Setup
In `.env`:
```ini
LLM_PROVIDER=anthropic
LLM_MODEL=claude-3-5-sonnet-20241022
ANTHROPIC_API_KEY=sk-ant-api03-your-anthropic-key
```

### 6.4 Local Ollama (Self-Hosted / Offline)
1. Install Ollama and pull your desired model:
   ```bash
   ollama pull llama3.2
   ```
2. In `.env`:
   ```ini
   LLM_PROVIDER=ollama
   LLM_MODEL=llama3.2
   OLLAMA_URL=http://localhost:11434
   ```

### 6.5 Mock Provider (Zero-Cost Local Testing)
For offline UI development and unit testing without consuming API credits:
```ini
LLM_PROVIDER=mock
LLM_MODEL=mock
EMBEDDING_PROVIDER=stub
```

---

## 7. Retrieval & Ranking Engine

PARS FORTUNA supports three retrieval strategies:

1. **`hybrid` (Recommended)**:
   - Queries dense vector index in Qdrant using cosine similarity.
   - Concurrently executes full-text keyword search in PostgreSQL using `to_tsvector` and `ts_rank_cd`.
   - Merges results using **Reciprocal Rank Fusion (RRF)**:
     $$\text{RRF Score}(d) = \sum_{m \in M} \frac{1}{k + r_m(d)}$$
     where $k = 60$ and $r_m(d)$ is the document rank in method $m$.
2. **`vector`**:
   - Pure semantic similarity search in Qdrant. Best for conceptual queries where exact keyword matching is sparse.
3. **`keyword`**:
   - Pure BM25 PostgreSQL search. Best for specific SKU numbers, IDs, and domain-specific acronyms.

---

## 8. Evaluation & Quality Assurance

PARS FORTUNA includes a built-in evaluation framework to benchmark RAG pipelines:
- **Retrieval Metrics**: Recall@1, Recall@5, Recall@10, Mean Reciprocal Rank (MRR), Normalized Discounted Cumulative Gain (NDCG@10).
- **Generation Metrics**: Faithfulness (groundedness in context), Answer Relevance, Citation Accuracy.
- **Side-by-Side Experimentation**: Compare two evaluation runs directly in the Desktop UI to evaluate prompt changes or chunking variations before deploying to production.

---

## 9. Production Deployment Checklist

1. [ ] **Set Production Secret**: Set `SECRET_KEY` in `.env` to a cryptographically secure 64-character random string.
2. [ ] **Disable Debug Mode**: Set `API_DEBUG=false`.
3. [ ] **Configure Rate Limiting**: Ensure `RateLimitMiddleware` sliding window is configured to match expected client quotas.
4. [ ] **Verify SSL/TLS**: Place FastAPI behind a reverse proxy (e.g. NGINX, Cloudflare, Traefik) terminating HTTPS.
5. [ ] **Run ASGI Workers**: In production, launch Uvicorn with multiple workers:
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
   ```
6. [ ] **Perform Health Check**: Monitor `GET /api/v1/health` for automated uptime reporting.
