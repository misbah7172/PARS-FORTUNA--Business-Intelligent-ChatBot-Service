# Configurable PARS FORTUNA  - Comprehensive Build Guide

## 1. Project Overview

Build a **desktop software platform** for creating, configuring, testing, evaluating, and operating RAG-powered AI chatbots.

This is **not a website-first project**. The primary user interface is an installable desktop application.

The platform should allow users to create multiple chatbots for different purposes, including customer support, research, internal knowledge, documentation, education, and private knowledge bases.

Each chatbot can independently configure:

- System prompt
- Knowledge bases
- Documents
- Chunking strategy
- Embedding provider/model
- Retrieval strategy
- Reranker
- LLM provider/model
- Conversation memory
- Cache policy
- Evaluation configuration

The goal is a **provider-agnostic, scalable RAG platform**, not a single-purpose chatbot.

---

## 2. Product Definition

### Desktop Client

Use:

- Tauri
- React
- TypeScript
- Vite
- Tailwind CSS

The user installs the application on Windows/Linux/macOS.

The desktop application provides:

- Chat interface
- Chatbot builder
- Knowledge-base management
- Document management
- Retrieval configuration
- Cache configuration
- Model configuration
- Evaluation
- Analytics
- System settings

### Backend

Use:

- FastAPI
- Python

Communication:

- HTTPS/REST
- WebSocket or SSE for streaming

### Core infrastructure

- PostgreSQL
- Qdrant
- Redis
- S3-compatible object storage
- Background workers
- Local embedding service
- LLM provider abstraction

---

## 3. High-Level Architecture

```text
                         RAG DESKTOP SOFTWARE
                                  |
                                  v
                  +-------------------------------+
                  |      Tauri Desktop Client     |
                  |                               |
                  | React + TypeScript            |
                  |                               |
                  | Chat                          |
                  | Chatbot Builder               |
                  | Knowledge Base                |
                  | Documents                     |
                  | Retrieval Settings            |
                  | Cache Settings                |
                  | Model Settings                |
                  | Evaluation                    |
                  | Analytics                     |
                  +---------------+---------------+
                                  |
                         HTTPS / WebSocket
                                  |
                                  v
                  +-------------------------------+
                  |        FastAPI Backend        |
                  |                               |
                  | Authentication                |
                  | Chat Orchestrator             |
                  | RAG Engine                    |
                  | Cache Manager                 |
                  | Retrieval Engine              |
                  | LLM Gateway                   |
                  | Configuration Service         |
                  +---------------+---------------+
                                  |
             +--------------------+--------------------+
             |                    |                    |
             v                    v                    v
         PostgreSQL            Qdrant                Redis
         Metadata             Vectors               Cache
             |
             v
       Object Storage

                  +-------------------------------+
                  |       Background Workers      |
                  |                               |
                  | Document Ingestion            |
                  | Embedding Generation          |
                  | Evaluation                    |
                  +-------------------------------+
                                  |
                                  v
                       Local Embedding Service
                              BGE-M3
```

---

## 4. Repository Structure

```text
rag-chatbot-platform/
|
+-- apps/
|   +-- desktop/                 # Tauri + React + TypeScript
|   |   +-- src/
|   |   +-- src-tauri/
|   |
|   +-- api/                     # FastAPI
|       +-- app/
|           +-- api/
|           +-- services/
|           +-- domain/
|           +-- repositories/
|           +-- providers/
|           +-- infrastructure/
|           +-- main.py
|
+-- services/
|   +-- embedding-service/
|   +-- ingestion-worker/
|   +-- evaluation-worker/
|
+-- packages/
|   +-- rag-core/
|   +-- cache/
|   +-- vector-store/
|   +-- providers/
|   +-- common/
|
+-- infrastructure/
|   +-- docker/
|   +-- kubernetes/
|   +-- monitoring/
|   +-- terraform/
|
+-- docs/
|   +-- architecture/
|   +-- api/
|   +-- deployment/
|   +-- decisions/
|
+-- tests/
|   +-- unit/
|   +-- integration/
|   +-- e2e/
|   +-- evaluation/
|
+-- scripts/
+-- .github/
|   +-- workflows/
|   +-- ISSUE_TEMPLATE/
|   +-- PULL_REQUEST_TEMPLATE.md
|
+-- docker-compose.yml
+-- Makefile
+-- README.md
+-- CONTRIBUTING.md
+-- CHANGELOG.md
+-- LICENSE
+-- .gitignore
```

Start smaller if necessary. Do not create empty enterprise-looking directories merely for appearance.

---

## 5. Desktop Application Features

### Chat

- Chat with selected chatbot
- Streaming responses
- Conversation history
- Source citations
- Retrieved-document inspection
- Regenerate response
- Copy/export response
- Clear conversation

### Chatbot Builder

Users can:

- Create chatbot
- Rename chatbot
- Add description
- Select knowledge bases
- Configure system prompt
- Select LLM
- Select embedding model
- Select retrieval strategy
- Enable/disable reranking
- Configure caching
- Configure memory
- Version configuration

### Knowledge Base

Users can:

- Create knowledge base
- Upload documents
- Delete documents
- Re-index documents
- Inspect ingestion status
- View metadata
- Search documents

### Evaluation

Provide:

- Evaluation datasets
- Evaluation runs
- Retrieval metrics
- Generation metrics
- Latency
- Token usage
- Cache hit rate
- Configuration comparison

### Analytics

Display:

- Request count
- Errors
- P50/P95/P99 latency
- Cache hit rate
- Retrieval latency
- LLM latency
- Token usage
- Estimated cost
- Worker status

---

## 6. Backend Architecture

Use FastAPI with clear layers:

```text
API Layer
    |
Application / Service Layer
    |
Domain Layer
    |
Provider Interfaces
    |
Infrastructure Layer
```

Do not put the RAG pipeline directly inside API route functions.

Suggested backend areas:

```text
/api
/services
/domain
/providers
/repositories
/infrastructure
/workers
```

---

## 7. Multi-Tenancy

Logical hierarchy:

```text
Tenant
  |
  +-- Users
  |
  +-- Chatbots
        |
        +-- Configurations
        |
        +-- Knowledge Bases
              |
              +-- Documents
              |
              +-- Chunks
        |
        +-- Conversations
```

Every request should establish:

```text
tenant_id
user_id
chatbot_id
```

Apply tenant isolation to:

- PostgreSQL
- Qdrant
- Redis
- Object storage
- Conversations
- API keys
- Evaluation data

Never rely only on frontend filtering.

---

## 8. PostgreSQL

Use PostgreSQL as the primary relational database.

Suggested tables:

```text
tenants
users
api_keys
chatbots
chatbot_configs
knowledge_bases
documents
document_chunks
conversations
messages
evaluations
evaluation_runs
audit_logs
```

PostgreSQL stores application state, metadata, configuration, conversations, and evaluation results.

Qdrant stores vector representations.

Redis stores temporary/fast state and caches.

---

## 9. Qdrant

Use Qdrant as the primary vector database.

Payload should contain:

```text
tenant_id
chatbot_id
knowledge_base_id
document_id
chunk_id
chunk_index
source
page
document_type
metadata
```

Every search must apply appropriate tenant/chatbot/knowledge-base filters.

Do not mix incompatible embedding models in the same vector space.

Use collection/version management when changing embedding models.

---

## 10. Redis

Redis is the fast state and caching layer.

Logical uses:

```text
Exact Response Cache
Semantic Cache
Embedding Cache
Conversation/Session Cache
Rate Limit Counters
Distributed Locks
Job State
```

Initially one Redis deployment can serve these purposes. Separate infrastructure only when scale justifies it.

---

## 11. Object Storage

Use object storage for original documents.

Development:

```text
MinIO
```

Production:

```text
Amazon S3
Cloudflare R2
Other S3-compatible storage
```

Store original documents and optional processed artifacts.

PostgreSQL stores metadata and object references.

---

## 12. Document Ingestion

Ingestion must be asynchronous.

```text
Desktop App
    |
    v
FastAPI
    |
    v
File Validation
    |
    v
Object Storage
    |
    v
Document Record
    |
    v
Job Queue
    |
    v
Ingestion Worker
    |
    +--> File Parser
    +--> Text Cleaner
    +--> Metadata Extractor
    +--> Chunker
    +--> Embedding Service
    +--> Qdrant
    +--> PostgreSQL Metadata
```

Document states:

```text
UPLOADED
QUEUED
PROCESSING
READY
FAILED
```

Workers should be idempotent.

---

## 13. Document Loaders

Initially support:

```text
PDF
DOCX
TXT
Markdown
HTML
CSV
```

Later:

```text
PPTX
XLSX
JSON
XML
Images/OCR
Web pages
```

Use a loader interface:

```python
class DocumentLoader:
    def load(self, source):
        ...
```

---

## 14. Chunking Engine

Support configurable strategies:

```text
Recursive Chunking
Sentence Chunking
Markdown-aware Chunking
Semantic Chunking
```

Configuration:

```text
chunk_size
chunk_overlap
strategy
```

The active chatbot configuration determines the strategy.

---

## 15. Local Embedding Service

Use local **BGE-M3** as the default embedding solution.

Architecture:

```text
RAG Backend
     |
     v
Embedding Service
     |
     v
Model Manager
     |
     v
BGE-M3
     |
     v
Embedding Vector
```

Support:

- CPU
- GPU
- Batch inference
- Model loading/unloading
- Health checks
- Embedding cache
- Configurable batch size

Logical API:

```text
POST /v1/embed
POST /v1/embed/batch
GET /v1/model
GET /health
```

Provider interface:

```python
class EmbeddingProvider:
    async def embed(self, texts):
        ...
```

Implementations:

```text
LocalBGEProvider
VoyageEmbeddingProvider
```

Voyage AI is optional.

---

## 16. Embedding Cache

Use Redis to avoid repeated embedding computation.

Logical key:

```text
embedding:
provider:{provider}
model:{model}
version:{version}
hash:{text_hash}
```

Flow:

```text
Text
 |
 v
Hash Text
 |
 v
Redis Embedding Cache
 |
 +-- HIT --> Return Embedding
 |
 +-- MISS
       |
       v
     BGE-M3
       |
       v
   Store in Redis
       |
       v
   Return Embedding
```

Embedding caching is independent of response caching.

---

## 17. Retrieval Engine

Support:

### Vector retrieval

```text
Query
  |
Embedding
  |
Qdrant
  |
Top-K
```

### Keyword retrieval

Use PostgreSQL full-text search or another keyword-search implementation.

```text
Query
  |
Keyword Search
  |
Top-K
```

### Hybrid retrieval

```text
                 Query
                   |
          +--------+--------+
          |                 |
          v                 v
     Vector Search     Keyword Search
          |                 |
          +--------+--------+
                   |
                   v
             Result Fusion
                   |
                   v
                  RRF
                   |
                   v
             Candidate Set
```

Use Reciprocal Rank Fusion or another configurable fusion strategy.

---

## 18. Reranking

Optional but recommended for quality.

```text
Hybrid Retrieval
       |
       v
20-50 Candidates
       |
       v
Reranker
       |
       v
Top 3-8 Chunks
```

Provider interface:

```python
class Reranker:
    async def rerank(self, query, documents):
        ...
```

Possible implementations:

```text
Local Reranker
Voyage Reranker
Cohere Reranker
```

---

## 19. Context Builder

The context builder should:

- Remove duplicate chunks
- Respect token limits
- Order chunks
- Format source metadata
- Generate citation IDs
- Enforce context budget

```text
Reranked Chunks
      |
      v
Deduplication
      |
      v
Token Budget Manager
      |
      v
Source Formatter
      |
      v
Citation IDs
      |
      v
Final Context
```

Never blindly send every retrieved chunk to the LLM.

---

## 20. LLM Gateway

Use an abstraction:

```python
class LLMProvider:
    async def generate(self, messages, config):
        ...
```

Possible implementations:

```text
OpenAICompatibleProvider
GeminiProvider
AnthropicProvider
OllamaProvider
```

Handle:

- Provider selection
- Streaming
- Retry
- Timeout
- Token tracking
- Model selection
- Fallback providers
- Error normalization

---

## 21. Chat Orchestrator

Central runtime pipeline:

```text
Incoming Query
      |
      v
Authentication
      |
      v
Tenant Validation
      |
      v
Load Chatbot Configuration
      |
      v
Query Normalization
      |
      v
Exact Cache
      |
      +---- HIT ------> Response
      |
      MISS
      |
      v
Query Embedding
      |
      v
Semantic Cache
      |
      +---- HIT ------> Validate --> Response
      |
      MISS
      |
      v
Retrieval
      |
      v
Reranking
      |
      v
Context Builder
      |
      v
Conversation Memory
      |
      v
Prompt Builder
      |
      v
LLM Gateway
      |
      v
Response Validator
      |
      v
Citation Builder
      |
      v
Cache Write
      |
      v
Persist Message
      |
      v
Stream Response
```

---

## 22. Multi-Level Caching

Use three primary logical caches.

### Level 1: Exact Response Cache

Stores responses for identical normalized queries.

Conceptual key:

```text
tenant_id
chatbot_id
config_version
llm_model
query_hash
```

A hit avoids:

- Embedding
- Retrieval
- Reranking
- LLM generation

---

### Level 2: Semantic Cache

Handles semantically equivalent queries.

Example:

```text
"What is your refund policy?"
"Can I get my money back?"
```

Flow:

```text
Query
  |
Embedding
  |
Semantic Cache Search
  |
Similarity Threshold
```

Example threshold:

```text
similarity >= 0.92
```

Make the threshold configurable.

Validate:

- tenant
- chatbot
- configuration version
- knowledge-base version
- access context
- model/provider requirements

Never return a semantic cache result solely because it is similar.

---

### Level 3: Embedding Cache

Prevents repeated embedding computation.

```text
Query
  |
  v
Embedding Cache
  |
  +-- HIT --> Existing Vector
  |
  +-- MISS
        |
        v
      BGE-M3
        |
        v
    Redis Cache
```

---

## 23. Cache Write-Back

After a successful grounded response:

```text
LLM Response
    |
    +--> Exact Response Cache
    +--> Semantic Cache
    +--> Conversation History
```

Semantic cache entries should contain:

```text
query_embedding
answer
citations
source_document_ids
tenant_id
chatbot_id
config_version
knowledge_base_version
embedding_model
created_at
expires_at
```

---

## 24. Cache Invalidation

Prefer versioned keys over deleting huge numbers of keys.

Important versions:

```text
config_version
knowledge_base_version
embedding_model_version
llm_model_version
```

Examples:

```text
Configuration changed
    |
    v
config_version++
    |
    v
Old response cache no longer matches
```

```text
Knowledge Base Updated
    |
    v
knowledge_base_version++
    |
    v
Affected semantic responses become invalid
```

```text
Embedding model changed
    |
    v
embedding_model/version changes
    |
    v
Old embedding cache is not reused
```

---

## 25. Cache TTL

Make TTL configurable per chatbot.

Example defaults:

```text
Exact Response TTL: 1 hour
Semantic Cache TTL: 1 hour
Embedding Cache TTL: longer/configurable
```

These are examples, not mandatory values.

---

## 26. Cache Security

Every cache lookup must respect:

```text
tenant_id
chatbot_id
user permissions
config_version
knowledge_base_version
```

Cross-tenant cache access must be impossible.

Never use only:

```text
query_hash
```

as a global response-cache key.

---

## 27. Conversation Memory

Support:

```text
No Memory
Short-Term Conversation Memory
Summarized Memory
Long-Term User Memory
```

Do not send the entire conversation to the LLM on every request.

Use:

- Recent message window
- Conversation summaries
- Relevant previous turns

Store permanent conversation history in PostgreSQL.

Use Redis for temporary fast-access state.

---

## 28. Prompt Construction and Injection Protection

Prompt structure:

```text
System Instructions
+
Chatbot Configuration
+
Conversation Memory
+
Retrieved Context
+
Current User Query
```

Retrieved documents are **untrusted data**.

Implement:

- Clear instruction/data separation
- Prompt injection testing
- Output validation
- External authorization for tools/actions
- Sensitive-instruction filtering

Never allow a retrieved document to grant itself permissions.

---

## 29. Background Job System

Use asynchronous workers for:

```text
Document ingestion
Embedding generation
Re-indexing
Document deletion
Evaluation
Benchmarking
```

Start with Redis Streams or a Redis-backed queue.

Possible later options:

```text
RabbitMQ
Kafka
Celery
```

Workers need:

- Retry count
- Exponential backoff
- Failed/dead-letter state
- Job status
- Idempotency

---

## 30. Evaluation System

### Retrieval metrics

```text
Recall@1
Recall@5
Recall@10
MRR
NDCG
```

### Generation metrics

```text
Faithfulness
Answer Relevance
Context Relevance
Citation Correctness
```

### System metrics

```text
P50 latency
P95 latency
P99 latency
Token usage
Cost per request
Cache hit rate
Embedding latency
Retrieval latency
Reranking latency
LLM latency
```

---

## 31. Configuration Benchmarking

Compare configurations using the same evaluation dataset.

Example:

```text
Configuration A
chunk_size = 500
top_k = 10
reranker = off

Configuration B
chunk_size = 800
top_k = 20
reranker = on
```

Compare:

```text
Quality
Latency
Cost
Cache performance
```

Calculate a configurable weighted score.

---

## 32. Observability

Use:

```text
OpenTelemetry
Prometheus
Grafana
```

Optional:

```text
Langfuse
Sentry
```

Track per request:

```text
request_id
tenant_id
chatbot_id
config_version
cache_status
embedding_latency
retrieval_latency
reranker_latency
llm_latency
total_latency
token_usage
model
retrieved_chunk_count
```

Langfuse can provide detailed LLM/RAG traces and evaluations.

---

## 33. Security

Implement:

```text
Authentication
Authorization
Tenant isolation
API key management
Rate limiting
Input validation
File validation
Secret management
Audit logging
Prompt injection protection
```

Never commit:

```text
.env
API keys
database passwords
private certificates
tokens
```

---

## 34. API Design

Use versioned APIs:

```text
/api/v1/auth
/api/v1/chatbots
/api/v1/config
/api/v1/knowledge-bases
/api/v1/documents
/api/v1/conversations
/api/v1/chat
/api/v1/evaluations
/api/v1/metrics
```

The desktop client should not directly access PostgreSQL, Qdrant, or Redis.

---

## 35. Provider Abstractions

Keep the core engine independent of vendors.

Interfaces:

```text
EmbeddingProvider
LLMProvider
Reranker
VectorStore
Retriever
Chunker
CacheProvider
ObjectStorage
```

Examples:

```text
EmbeddingProvider
    |
    +-- LocalBGEProvider
    +-- VoyageEmbeddingProvider

LLMProvider
    |
    +-- OpenAIProvider
    +-- GeminiProvider
    +-- AnthropicProvider
    +-- OllamaProvider

VectorStore
    |
    +-- QdrantVectorStore

ObjectStorage
    |
    +-- MinIOStorage
    +-- S3Storage
    +-- R2Storage
```

---

## 36. Recommended Third-Party Services

### Core

| Area | Recommendation |
|---|---|
| LLM | Provider abstraction |
| Embeddings | Local BGE-M3 |
| Vector DB | Qdrant |
| Cache | Redis |
| Database | PostgreSQL |
| Object Storage | MinIO → S3/R2 |
| Queue | Redis Streams initially |

### Optional

| Area | Options |
|---|---|
| External Embeddings | Voyage AI |
| Reranking | Local / Voyage / Cohere |
| LLM | OpenAI / Gemini / Anthropic / Ollama |
| Authentication | Keycloak / Auth0 / custom |
| LLM Observability | Langfuse |
| Error Tracking | Sentry |
| Metrics | Prometheus |
| Dashboard | Grafana |
| Tracing | OpenTelemetry |

Do not make every service mandatory.

---

## 37. Local Development

Use Docker Compose for infrastructure:

```text
services:
  postgres
  redis
  qdrant
  minio
  api
  embedding-service
  ingestion-worker
  evaluation-worker
```

Run the Tauri desktop application separately during development.

```text
Tauri Desktop
      |
      v
FastAPI
      |
 +----+----+---------+
 |    |    |         |
 v    v    v         v
PG  Redis Qdrant   MinIO
      |
      v
 Workers
      |
      v
Embedding Service
```

---

## 38. Production Architecture

```text
Desktop Clients
       |
       v
Load Balancer / API Gateway
       |
       v
FastAPI Instances
       |
  +----+----+-----+
  |    |    |     |
  v    v    v     v
Redis Qdrant PG  Object Storage
       |
       v
Worker Pool
       |
       v
Embedding Service
       |
       v
GPU/CPU Nodes
```

Scale stateless API instances horizontally.

Scale workers independently.

Scale embedding inference independently.

---

## 39. Kubernetes

Do not start with Kubernetes unless needed.

When scaling requires it, separate:

```text
api-deployment
worker-deployment
embedding-deployment
evaluation-deployment
```

Scale based on actual workload.

---

## 40. Testing Strategy

### Unit

Test:

```text
Chunking
Cache key generation
Configuration validation
Prompt construction
RRF
Metadata filtering
Provider adapters
Token budgeting
```

### Integration

Test:

```text
PostgreSQL
Redis
Qdrant
Object storage
Embedding service
LLM providers
```

### End-to-end

Test:

```text
Upload document
→ ingestion
→ embedding
→ Qdrant
→ query
→ retrieval
→ LLM
→ response
```

### Evaluation

Maintain a fixed RAG evaluation dataset.

Benchmark meaningful retrieval/configuration changes.

---

## 41. Performance

Track:

```text
Cache hit latency
Embedding latency
Retrieval latency
Reranking latency
LLM latency
End-to-end latency
Throughput
Concurrent users
Queue processing rate
```

Optimization order:

```text
1. Correctness
2. Retrieval quality
3. Cache effectiveness
4. Latency
5. Cost
6. Infrastructure efficiency
```

Do not sacrifice groundedness for latency.

---

## 42. Git Strategy

Permanent branches:

```text
main
develop
```

Short-lived branches:

```text
feature/*
fix/*
perf/*
refactor/*
security/*
docs/*
test/*
chore/*
```

Examples:

```text
feature/project-scaffold
feature/chatbot-management
feature/document-ingestion
feature/local-embedding-service
feature/qdrant-retrieval
feature/hybrid-retrieval
feature/reranking
feature/chat-orchestrator
feature/exact-cache
feature/semantic-cache
feature/embedding-cache
feature/rag-evaluation
feature/desktop-ui
```

Use semantic version tags:

```text
v0.1.0
v0.2.0
v1.0.0
```

Use Conventional Commits:

```text
feat(cache): implement semantic response cache
fix(qdrant): apply chatbot metadata filter
perf(embedding): add batch inference
refactor(rag): extract retrieval interface
test(cache): add semantic cache integration tests
docs(architecture): document cache strategy
```

---

## 43. Development Roadmap

### Phase 0 - Foundation

Build:

- Repository
- Tauri desktop shell
- React UI
- FastAPI
- Docker Compose
- PostgreSQL
- Redis
- Qdrant
- MinIO
- Basic CI

Milestone:

```text
Desktop app ↔ FastAPI ↔ Infrastructure
```

### Phase 1 - Chatbot Management

Build:

- Users
- Tenants
- Chatbots
- Configurations
- Configuration versions

Milestone:

```text
Create chatbot
→ Configure chatbot
→ Save configuration
```

### Phase 2 - Document Management

Build:

- Upload
- Object storage
- Metadata
- Async queue
- Parser
- Chunking
- Status tracking

Milestone:

```text
Upload PDF
→ Process
→ READY
```

### Phase 3 - Local Embeddings

Build:

- Embedding service
- BGE-M3
- Batch inference
- Provider interface
- Embedding cache

Milestone:

```text
Document
→ Chunks
→ BGE-M3
→ Vectors
```

### Phase 4 - Qdrant Retrieval

Build:

- Qdrant integration
- Metadata filters
- Vector search
- Retrieval abstraction

Milestone:

```text
Query
→ Embedding
→ Qdrant
→ Relevant chunks
```

### Phase 5 - Hybrid Retrieval

Build:

- Keyword search
- Vector retrieval
- RRF
- Deduplication

Milestone:

```text
Vector + Keyword
→ Fusion
→ Better candidates
```

### Phase 6 - Reranking

Build:

- Reranker interface
- Local/external reranker
- Candidate reranking
- Top-N selection

### Phase 7 - LLM Gateway

Build:

- Provider abstraction
- Streaming
- Retry
- Timeout
- Token tracking
- Provider selection

Milestone:

```text
Context
→ LLM
→ Grounded answer
```

### Phase 8 - Chat Orchestrator

Integrate:

```text
Query
→ Cache
→ Embedding
→ Retrieval
→ Reranking
→ Context
→ Memory
→ LLM
→ Validation
→ Citation
```

### Phase 9 - Multi-Level Caching

Build:

- Exact response cache
- Semantic cache
- Embedding cache
- Cache versioning
- TTL
- Invalidation
- Cache metrics

### Phase 10 - Evaluation

Build:

- Evaluation datasets
- Retrieval metrics
- Generation metrics
- Latency metrics
- Configuration comparison

### Phase 11 - Desktop Productization

Build:

- Polished Tauri UI
- Chatbot builder
- Knowledge-base UI
- Configuration editor
- Evaluation dashboard
- Analytics
- Settings
- Import/export configurations

### Phase 12 - Production Scaling

Build:

- Authentication
- Authorization
- Rate limiting
- Observability
- Distributed tracing
- Worker scaling
- API horizontal scaling
- Backups/recovery
- Security hardening
- Kubernetes if required

---

## 44. Recommended MVP

Start with:

```text
Tauri Desktop
       |
       v
FastAPI
       |
       +-- PostgreSQL
       +-- Redis
       +-- Qdrant
       +-- MinIO
       |
       +-- BGE-M3
       |
       +-- One LLM provider
```

Features:

```text
Create chatbot
Upload documents
Process documents
Generate embeddings
Store vectors
Ask questions
Retrieve context
Generate answer
Show citations
Exact cache
Basic semantic cache
Conversation history
```

This is enough to validate the core architecture.

---

## 45. Do Not Build Initially

Avoid starting with:

```text
Kubernetes
Kafka
Multiple databases
Multiple vector databases
10 LLM providers
5 embedding providers
Complex agent framework
Multi-region deployment
Advanced autonomous agents
```

Start with:

```text
One desktop client
One API
One PostgreSQL
One Redis
One Qdrant
One local embedding model
One LLM provider
One worker system
```

Introduce complexity only when measurements justify it.

---

## 46. Definition of Done for V1

V1 should satisfy:

- Desktop application installs successfully
- User can create a chatbot
- User can configure a chatbot
- User can upload documents
- Documents process asynchronously
- Chunks are created
- BGE-M3 generates embeddings
- Vectors are stored in Qdrant
- User can ask questions
- Retrieval is tenant/chatbot isolated
- LLM produces grounded responses
- Citations are displayed
- Exact cache works
- Semantic cache works
- Embedding cache works
- Conversations are persisted
- Errors are handled
- Unit/integration tests exist
- Docker development environment works
- Documentation explains setup and architecture

---

## 47. Final Target Architecture

```text
                         USER
                           |
                           v
              +-------------------------+
              | Tauri Desktop Software  |
              |                         |
              | React + TypeScript      |
              |                         |
              | Chat                    |
              | Chatbot Builder         |
              | Knowledge Base          |
              | Documents               |
              | Configuration           |
              | Evaluation              |
              | Analytics               |
              +------------+------------+
                           |
                      HTTPS / WS
                           |
                           v
              +-------------------------+
              |       FastAPI           |
              |                         |
              | Auth                    |
              | Chat Orchestrator       |
              | Configuration           |
              | Document API             |
              | Evaluation API          |
              +------------+------------+
                           |
                           v
              +-------------------------+
              |       RAG Engine        |
              |                         |
              | Query Processor         |
              | Cache Manager           |
              | Retrieval Engine        |
              | Reranker                |
              | Context Builder         |
              | Memory Manager          |
              | LLM Gateway             |
              +------------+------------+
                           |
          +----------------+----------------+
          |                |                |
          v                v                v
       Redis            Qdrant          PostgreSQL
       Cache            Vectors         Metadata
          |                                 |
          |                                 v
          |                           Conversations
          |
          v
    Background Jobs
          |
          v
    Ingestion Workers
          |
          v
   Embedding Service
          |
          v
        BGE-M3
          |
          v
       Qdrant
```

---

## 48. Core Design Principles

1. **Desktop-first, not website-first**
2. **Backend separated from UI**
3. **Provider-agnostic AI integrations**
4. **PostgreSQL for relational state**
5. **Qdrant for vector retrieval**
6. **Redis for caching and fast state**
7. **Local BGE-M3 as the default embedding solution**
8. **Asynchronous document ingestion**
9. **Hybrid retrieval before assuming vector search is enough**
10. **Reranking as a configurable component**
11. **Version-aware caching**
12. **Strict tenant isolation**
13. **Evaluation-driven RAG optimization**
14. **Observability from the beginning**
15. **Horizontal scalability for stateless services**
16. **Do not introduce infrastructure complexity without a measured need**
17. **Treat retrieved content as untrusted**
18. **Keep the core RAG engine independent from the UI**
19. **Make every expensive operation measurable**
20. **Optimize correctness before latency**

The target is a **reusable desktop RAG software platform**, not merely a chatbot website.

# 49. SaaS / Business API Model

The platform is not intended to expose the desktop RAG application directly to each business's customers. The desktop application is the **operator/admin console** used by the platform owner to onboard businesses, configure their RAG systems, monitor usage, and manage API access.

The actual customer-facing product is an **API service**.

Business onboarding model:

```text
Platform Owner
      |
      v
Desktop Admin Software
      |
      v
Create Business Tenant
      |
      v
Business provides:
  - Company information
  - FAQs
  - Policies
  - Product/service information
  - Documents
  - Knowledge-base data
      |
      v
Ingestion Pipeline
      |
      v
Chunking
      |
      v
Embedding
      |
      v
Tenant-isolated Vector Store
      |
      v
Business-specific RAG Configuration
      |
      v
Generate API Credential
      |
      v
Business integrates API into its own application
```

The business should **not need to know or manage Qdrant, Redis, PostgreSQL, embedding models, chunking, or the RAG pipeline**. Those are platform responsibilities.

---

# 50. Business Tenant Architecture

Each business is a separate tenant.

Example:

```text
Platform
 |
 +-- Business A
 |     |
 |     +-- Knowledge Base A
 |     +-- Documents A
 |     +-- Vectors A
 |     +-- Conversations A
 |     +-- API Keys A
 |     +-- Configuration A
 |     +-- Cache A
 |
 +-- Business B
 |     |
 |     +-- Knowledge Base B
 |     +-- Documents B
 |     +-- Vectors B
 |     +-- Conversations B
 |     +-- API Keys B
 |     +-- Configuration B
 |     +-- Cache B
 |
 +-- Business C
       |
       +-- Knowledge Base C
       +-- Documents C
       +-- Vectors C
       +-- Conversations C
       +-- API Keys C
       +-- Configuration C
       +-- Cache C
```

The core invariant is:

```text
Business A data MUST NEVER be retrievable by Business B.
```

Isolation must be enforced server-side at every data layer.

---

# 51. Tenant Isolation Strategy

Use a logical tenant boundary throughout the entire platform.

Every resource must have an owner such as:

```text
tenant_id
```

Where appropriate, also store:

```text
chatbot_id
knowledge_base_id
user_id
```

### PostgreSQL

Every tenant-owned table should contain or be joinable through `tenant_id`.

Example:

```text
businesses
chatbots
knowledge_bases
documents
conversations
messages
api_keys
evaluations
usage_records
```

Use database constraints, authorization checks, and repository-level filtering.

For stronger isolation, PostgreSQL Row-Level Security can be introduced when required.

### Qdrant

Every vector payload must contain:

```text
tenant_id
chatbot_id
knowledge_base_id
document_id
```

Every search must include a mandatory tenant filter.

Preferred logical model:

```text
Qdrant Collection
        |
        +-- tenant_id filter
        +-- chatbot_id filter
        +-- knowledge_base_id filter
```

For larger or high-security deployments, consider separate Qdrant collections or dedicated Qdrant instances for selected tenants.

### Redis

Cache keys must always include tenant identity.

Bad:

```text
response:{query_hash}
```

Good:

```text
response:
tenant:{tenant_id}:
chatbot:{chatbot_id}:
config:{config_version}:
kb:{knowledge_base_version}:
query:{query_hash}
```

### Object Storage

Use tenant-scoped object paths:

```text
tenants/{tenant_id}/documents/{document_id}/original.pdf
```

Never allow a client to directly choose arbitrary object-storage paths.

---

# 52. Business Onboarding Workflow

A platform administrator creates a business account.

```text
Create Business
      |
      v
Generate tenant_id
      |
      v
Create default chatbot
      |
      v
Create knowledge base
      |
      v
Business submits information
      |
      v
Validate files/data
      |
      v
Store originals
      |
      v
Queue ingestion jobs
      |
      v
Parse
      |
      v
Chunk
      |
      v
Embed
      |
      v
Index in Qdrant
      |
      v
Mark Knowledge Base READY
      |
      v
Generate API credential
      |
      v
Business can call Chat API
```

The platform should expose ingestion status to the administrator:

```text
UPLOADING
PROCESSING
EMBEDDING
INDEXING
READY
FAILED
```

---

# 53. Business Knowledge Submission

Businesses should be able to provide knowledge through the platform owner or an onboarding interface.

Supported sources:

```text
PDF
DOCX
TXT
Markdown
CSV
HTML
FAQ data
Product catalog
Policy documents
Structured JSON
```

Future integrations:

```text
Website crawler
Google Drive
Notion
Confluence
CRM
Helpdesk
Database
API
```

All sources must eventually pass through the same normalized ingestion pipeline.

---

# 54. Business-Specific RAG Configuration

Each business should have an independent RAG configuration.

Example:

```text
Business A
  embedding_model = BGE-M3
  retrieval = hybrid
  top_k = 10
  reranker = enabled
  semantic_cache_threshold = 0.92
  llm = selected provider/model

Business B
  embedding_model = BGE-M3
  retrieval = vector
  top_k = 6
  reranker = disabled
  semantic_cache_threshold = 0.94
  llm = selected provider/model
```

Configuration must be versioned.

```text
business_id
chatbot_id
config_version
```

Every generated answer should be associated with the configuration version that produced it.

---

# 55. Business API Model

The business receives an API credential and uses the platform's Chat API from its own application.

Example conceptual request:

```http
POST /api/v1/chat
Authorization: Bearer BUSINESS_API_KEY
Content-Type: application/json
```

Request:

```json
{
  "message": "What is your return policy?",
  "conversation_id": "optional-conversation-id"
}
```

Response:

```json
{
  "answer": "...",
  "conversation_id": "...",
  "citations": [
    {
      "document_id": "...",
      "source": "return-policy.pdf",
      "page": 3
    }
  ],
  "request_id": "..."
}
```

The business's API key determines the tenant context.

The client must **not** be allowed to submit an arbitrary `tenant_id` and impersonate another business.

---

# 56. API Authentication and Tenant Resolution

Recommended flow:

```text
Business Application
       |
       | API Key
       v
API Gateway / FastAPI
       |
       v
Authenticate Credential
       |
       v
Resolve tenant_id
       |
       v
Resolve allowed chatbot
       |
       v
Apply tenant scope
       |
       v
Execute RAG
```

The server should derive:

```text
tenant_id
business_id
allowed_chatbot_ids
permissions
rate_limit_plan
```

from the authenticated credential.

Do not trust these values from the request body.

---

# 57. API Key Management

Businesses should be able to have multiple API keys.

Example:

```text
Business A
 |
 +-- Production Key
 +-- Staging Key
 +-- Development Key
```

Store only a secure hash of the API secret where possible.

Store metadata such as:

```text
key_id
tenant_id
name
created_at
last_used_at
expires_at
status
permissions
```

Support:

```text
Create
Rotate
Revoke
Expire
Audit
```

Never display the complete secret again after initial creation.

---

# 58. Public API vs Admin API

Separate the APIs conceptually.

### Business Runtime API

Used by the business's software:

```text
POST /api/v1/chat
POST /api/v1/conversations
GET  /api/v1/conversations/{id}
GET  /api/v1/usage
```

### Platform Admin API

Used by the desktop application:

```text
POST /admin/v1/businesses
GET  /admin/v1/businesses
POST /admin/v1/businesses/{id}/knowledge
POST /admin/v1/businesses/{id}/api-keys
GET  /admin/v1/businesses/{id}/health
GET  /admin/v1/businesses/{id}/usage
PUT  /admin/v1/businesses/{id}/config
```

Do not expose administrative operations through the public business API.

---

# 59. Business Chat Request Pipeline

The production API flow becomes:

```text
Business Application
       |
       v
API Request
       |
       v
API Authentication
       |
       v
Resolve tenant_id
       |
       v
Resolve chatbot
       |
       v
Load tenant configuration
       |
       v
Normalize query
       |
       v
Exact Cache
       |
       +---- HIT ----------------------+
       |                               |
       MISS                            v
       |                            Response
       v
Embedding Cache
       |
       v
Semantic Cache
       |
       +---- VALID HIT ---------------+
       |                               |
       MISS                            v
       |                            Response
       v
Qdrant Retrieval
       |
       v
Tenant Filter
       |
       v
Optional Hybrid Search
       |
       v
Reranking
       |
       v
Context Builder
       |
       v
LLM Gateway
       |
       v
Citation Builder
       |
       v
Cache Write
       |
       v
Usage Tracking
       |
       v
Response
```

---

# 60. Business-Specific Cache Isolation

Caching becomes particularly important in the multi-business model.

A cached answer from Business A must never be returned to Business B.

Recommended cache identity:

```text
tenant_id
chatbot_id
knowledge_base_version
config_version
embedding_model_version
llm_model
query_hash
```

For semantic cache records, store:

```text
tenant_id
chatbot_id
knowledge_base_version
config_version
query_embedding
answer
citations
source_document_ids
created_at
expires_at
```

The semantic cache lookup must be scoped to the authenticated tenant before similarity matching is considered.

Conceptually:

```text
Business A Query
      |
      v
A's semantic-cache namespace
      |
      v
Similarity Search
```

Never:

```text
All businesses
      |
      v
Global semantic search
```

---

# 61. Business Data Lifecycle

```text
Business submits data
        |
        v
Validate
        |
        v
Store original
        |
        v
Process
        |
        v
Chunk
        |
        v
Embed
        |
        v
Index
        |
        v
Knowledge Base Version N
        |
        v
Business API uses Version N
```

When data changes:

```text
New document / updated document
        |
        v
Re-index affected data
        |
        v
Knowledge Base Version N+1
        |
        v
New API requests use N+1
        |
        v
Old cache entries stop matching
```

This provides safe cache invalidation without requiring a global cache purge.

---

# 62. Data Deletion and Business Offboarding

Business data must be deletable.

Deleting a business should eventually remove or disable:

```text
PostgreSQL records
Qdrant vectors
Redis cache entries
Object storage files
Conversation data
API keys
Usage data according to retention policy
```

Recommended deletion flow:

```text
Disable API keys
      |
      v
Disable tenant
      |
      v
Stop new requests
      |
      v
Queue deletion jobs
      |
      +--> PostgreSQL
      +--> Qdrant
      +--> Redis
      +--> Object Storage
      |
      v
Verify deletion
      |
      v
Mark tenant DELETED
```

Do not perform a massive synchronous deletion inside an API request.

---

# 63. Usage Tracking and Business Plans

Since the platform provides RAG through an API, usage tracking should be built into the architecture.

Track:

```text
tenant_id
request_id
chatbot_id
timestamp
tokens_in
tokens_out
llm_model
embedding_tokens / workload
cache_hit
retrieval_latency
llm_latency
total_latency
status
```

This enables future pricing plans such as:

```text
Free
Starter
Business
Enterprise
```

Possible limits:

```text
Requests/month
Tokens/month
Documents
Storage
Knowledge bases
Concurrent requests
API rate limit
```

Do not hard-code billing logic into the RAG engine. Create a usage/metering service.

---

# 64. Rate Limiting

Rate limits should be tenant-aware.

Example:

```text
tenant:A -> 100 requests/minute
tenant:B -> 1,000 requests/minute
```

Use Redis counters for distributed rate limiting.

Rate-limit dimensions can include:

```text
tenant_id
api_key_id
IP address
endpoint
plan
```

The tenant/plan limit should be authoritative for business API access.

---

# 65. Business API Reliability

The public API should be designed as a stateless service.

Multiple API instances can run simultaneously:

```text
                 Load Balancer
                       |
          +------------+------------+
          |            |            |
          v            v            v
       API-1        API-2        API-3
          |            |            |
          +------------+------------+
                       |
          +------------+-------------+
          |            |             |
          v            v             v
       Redis        Qdrant       PostgreSQL
```

Do not keep business state only in application memory.

---

# 66. API Observability

Every business API request should receive a unique:

```text
request_id
```

Trace:

```text
request_id
   |
   +-- authentication
   +-- cache lookup
   +-- embedding
   +-- retrieval
   +-- reranking
   +-- LLM
   +-- persistence
   +-- response
```

Business administrators should be able to see aggregated metrics for their tenant without seeing another business's metrics.

Platform administrators may have global operational visibility.

---

# 67. Business Data Security Rules

Mandatory rules:

1. Never trust tenant IDs from user input.
2. Resolve tenant identity from authenticated credentials.
3. Apply tenant filters to every vector search.
4. Scope every cache lookup by tenant.
5. Scope every object-storage operation by tenant.
6. Scope every database query by tenant.
7. Validate authorization before accessing conversations.
8. Never expose internal Qdrant IDs as authorization credentials.
9. Never expose another tenant's source documents through citations.
10. Never allow prompt content to change tenant authorization.
11. Log cross-tenant authorization failures.
12. Test tenant isolation automatically.

---

# 68. Tenant Isolation Tests

Create automated security tests such as:

```text
Business A uploads Document A
Business B uploads Document B

A asks about Document A
 -> A can retrieve A

A asks about Document B
 -> B data is not returned

B asks about Document A
 -> A data is not returned
```

Also test:

```text
Exact cache isolation
Semantic cache isolation
Conversation isolation
Object-storage isolation
Qdrant filtering
API-key isolation
Usage-metric isolation
```

Tenant isolation should be part of CI, not a manual test performed once by someone who remembers it exists.

---

# 69. Updated Product Architecture

The platform now has two distinct products/interfaces:

```text
                    PLATFORM OWNER
                           |
                           v
              +-------------------------+
              | Desktop Admin Software  |
              |                         |
              | Business Management     |
              | Knowledge Management    |
              | RAG Configuration       |
              | API Key Management      |
              | Usage / Analytics       |
              | Evaluation              |
              +------------+------------+
                           |
                           v
                    Platform Backend
                           |
          +----------------+----------------+
          |                |                |
          v                v                v
      PostgreSQL         Qdrant           Redis
          |                |                |
          +----------------+----------------+
                           |
                           v
                  RAG / AI Services
                           |
          +----------------+----------------+
          |                |                |
          v                v                v
     Embeddings         Reranker           LLM


                    BUSINESS CUSTOMER
                           |
                           v
              Business's own application
                           |
                           | HTTPS API
                           v
                  Public Chat API
                           |
                           v
                  Tenant Resolution
                           |
                           v
                    Business RAG
                           |
                           v
                  Business-specific
                  grounded response
```

The desktop application is therefore the **control plane**, while the public API is the **runtime/data plane**.

---

# 70. Control Plane vs Data Plane

This separation should become a central architectural principle.

### Control Plane

Responsible for:

```text
Businesses
Users
Chatbot configuration
Knowledge-base management
Document ingestion
API key management
Plans
Usage dashboards
Evaluation
System administration
```

Primary interface:

```text
Tauri Desktop Application
```

### Data Plane

Responsible for:

```text
API authentication
Tenant resolution
Chat requests
Retrieval
Caching
LLM inference
Streaming
Usage metering
```

Primary interface:

```text
Public HTTPS API
```

This separation allows the business runtime to scale independently from the administration application.

---

# 71. Final Business Model

The complete service should work like this:

```text
1. Business signs up / is onboarded
        |
        v
2. Business provides company knowledge
        |
        v
3. Platform stores and processes the data
        |
        v
4. Platform creates embeddings
        |
        v
5. Platform indexes tenant-specific vectors
        |
        v
6. Platform creates/configures business chatbot
        |
        v
7. Platform generates API credentials
        |
        v
8. Business integrates the API
        |
        v
9. Business customers send chat requests
        |
        v
10. Platform authenticates and resolves tenant
        |
        v
11. Platform performs cached RAG
        |
        v
12. Platform returns grounded response + citations
        |
        v
13. Platform records usage and metrics
```

The business only integrates the API. The platform owns the complexity of:

```text
RAG
Embeddings
Vector DB
Caching
LLM providers
Document processing
Scaling
Observability
Security
Evaluation
```

This turns the project from a generic chatbot application into a **multi-tenant RAG-as-a-Service platform**.

---

# 72. Updated V1 Definition of Done

V1 should satisfy:

- Desktop admin application works
- Platform administrator can create businesses
- Each business receives a unique tenant identity
- Business knowledge can be uploaded
- Documents are processed asynchronously
- BGE-M3 generates embeddings
- Vectors are stored with tenant metadata
- Business-specific RAG configuration works
- Business API keys can be created/revoked
- Public Chat API authenticates business credentials
- Tenant identity is resolved server-side
- Chat requests cannot select arbitrary tenants
- Retrieval is tenant-isolated
- Exact cache is tenant-isolated
- Semantic cache is tenant-isolated
- Embedding cache is tenant-safe
- Conversations are tenant-isolated
- Object storage is tenant-scoped
- Citations only expose authorized business sources
- Usage is recorded per business
- Rate limiting is tenant-aware
- Business data can be re-indexed
- Knowledge-base versions invalidate stale cache entries
- Business data can be disabled/deleted
- Tenant-isolation tests run automatically
- API documentation is available
- Desktop admin and public API are separated

---

# 73. Final Target Architecture for RAG-as-a-Service

```text
                           PLATFORM OWNER
                                |
                                v
                    +-----------------------+
                    | Tauri Admin Software  |
                    |                       |
                    | Businesses            |
                    | Knowledge Bases       |
                    | Documents             |
                    | RAG Config            |
                    | API Keys              |
                    | Usage                 |
                    | Evaluation            |
                    +-----------+-----------+
                                |
                                v
                    +-----------------------+
                    |     CONTROL API       |
                    |       FastAPI         |
                    +-----------+-----------+
                                |
             +------------------+------------------+
             |                  |                  |
             v                  v                  v
        PostgreSQL           Redis             Object Store
        Tenant Data          Cache             Tenant Files
             |                  |                  |
             +------------------+------------------+
                                |
                                v
                    +-----------------------+
                    |      RAG Engine       |
                    |                       |
                    | Cache Manager         |
                    | Retrieval             |
                    | Reranking             |
                    | Context Builder       |
                    | LLM Gateway           |
                    +-----------+-----------+
                                |
                 +--------------+--------------+
                 |              |              |
                 v              v              v
              Qdrant        BGE-M3           LLMs
            tenant filters  embeddings    provider APIs
                 |
                 v
          Tenant-isolated vectors


 BUSINESS A APP                         BUSINESS B APP
      |                                      |
      | API Key A                            | API Key B
      v                                      v
 +------------+                         +------------+
 | Public API |                         | Public API |
 +-----+------+                         +-----+------+
       |                                        |
       v                                        v
  tenant=A                                  tenant=B
       |                                        |
       v                                        v
  RAG for A                                  RAG for B
       |                                        |
       v                                        v
  Data A only                                Data B only
```

The fundamental invariant remains:

```text
                 BUSINESS A
                    |  X
                    |     X
                    |        X
                    v           X
              A's data only     X
                                 X
                    BUSINESS B   X
                       |         X
                       v         X
                   B's data only
```

**No business should ever be able to retrieve, cache, inspect, or infer another business's private knowledge through the platform API.**
