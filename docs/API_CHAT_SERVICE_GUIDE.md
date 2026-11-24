# PARS FORTUNA — Chat Service API Integration Guide

**Product Version:** `v1.0.0 (FORTUNA PUBLICA)`  
**Protocol:** REST API & Server-Sent Events (SSE)  
**Base URL:** `http://127.0.0.1:8000/api/v1`  

---

## 1. Overview & Architecture

PARS FORTUNA provides an enterprise-grade, multi-tenant Retrieval-Augmented Generation (RAG) chat service. It features:
- **Tenant Isolation**: Multi-tenant database partitioning across all resources.
- **Dynamic Fleet Configurations**: Per-chatbot hyperparameter overrides (prompt template, LLM model, temperature, top-k, retrieval fusion, memory window).
- **Hybrid Retrieval Grounding**: Combines dense vector similarity (Qdrant) and full-text keyword search (PostgreSQL BM25) with Reciprocal Rank Fusion (RRF).
- **Multi-Level Caching**: L1 Exact String Cache (Redis), L2 Semantic Vector Cache (Qdrant), and L3 Embedding Vector Cache (Redis).
- **Dual Response Modes**: Standard non-streaming JSON responses and low-latency Server-Sent Events (SSE) token streaming.

```
+-----------------------------------------------------------------------------------+
|                                 Client Application                                |
+-----------------------------------------------------------------------------------+
                                         │
                   POST /api/v1/chat     │  POST /api/v1/chat (stream=true)
                   (Standard JSON)       │  (Server-Sent Events)
                                         ▼
+-----------------------------------------------------------------------------------+
|                        PARS FORTUNA API Gateway & Middleware                      |
|           - Rate Limiter (100 req/min/IP)  - Request ID Tracing (X-Request-ID)     |
|           - Security Headers Middleware    - Tenant Context Resolver              |
+-----------------------------------------------------------------------------------+
                                         │
                                         ▼
+-----------------------------------------------------------------------------------+
|                                  RAG Orchestrator                                 |
|                                                                                   |
|  [1. L1 Exact Cache] ──(Hit)──────────────────────────────┐                       |
|           │ (Miss)                                         │                       |
|  [2. L2 Semantic Cache] ──(Cosine >= 0.92 Hit)────────────┤                       |
|           │ (Miss)                                         │                       |
|  [3. Query Embedding (L3 Cache / BGE-M3)]                  │                       |
|           │                                                │                       |
|  [4. Hybrid Retrieval (Qdrant Vector + Postgres BM25)]     │                       |
|           │                                                │                       |
|  [5. RRF Fusion & Optional Reranking]                      │                       |
|           │                                                │                       |
|  [6. Prompt & Context Assembler]                           │                       |
|           │                                                │                       |
|  [7. LLM Stream / Generate (OpenAI / Gemini / Anthropic)]  │                       |
+────────────────────────────────────────────────────────────┼───────────────────────+
                                                             ▼
                                                Fast Response to Client
```

---

## 2. API Conventions & Headers

### Standard Headers
| Header | Required | Description | Example |
| :--- | :--- | :--- | :--- |
| `Content-Type` | **Yes** (for POST/PUT) | Payload MIME type | `application/json` or `multipart/form-data` |
| `Accept` | Optional | Accepted response format | `application/json` or `text/event-stream` |
| `X-Request-ID` | Optional | Client-side correlation ID for end-to-end tracing | `req_9a8b7c6d` |

### Response Headers
| Header | Description |
| :--- | :--- |
| `X-Request-ID` | Unique request tracking identifier generated per transaction |
| `X-Response-Time` | Total server execution latency (e.g. `45.2ms`) |
| `X-RateLimit-Limit` | Maximum allowable requests in the current sliding window (`100`) |
| `X-RateLimit-Remaining` | Remaining requests available before HTTP 429 throttling |
| `X-RateLimit-Reset` | Unix timestamp when the rate limit window resets |

---

## 3. Step-by-Step Integration Workflow

### Step 1: Health & Readiness Probe
Verify all backing microservices (PostgreSQL, Qdrant, Redis, MinIO) are healthy.

```http
GET /api/v1/health HTTP/1.1
Host: 127.0.0.1:8000
```

**Response (200 OK):**
```json
{
  "status": "ok",
  "version": "1.0.0",
  "timestamp": "2026-08-28T15:30:00.000Z",
  "services": {
    "database": "connected",
    "qdrant": "connected",
    "redis": "connected",
    "minio": "connected"
  }
}
```

---

### Step 2: Create or Select a Chatbot Agent
Each chatbot defines its own persona, system instructions, and RAG configuration.

```http
POST /api/v1/chatbots HTTP/1.1
Host: 127.0.0.1:8000
Content-Type: application/json

{
  "name": "Enterprise Support Assistant",
  "description": "Grounds customer inquiries on internal support manuals and SLAs",
  "avatar": "🤖"
}
```

**Response (201 Created):**
```json
{
  "id": "847f767d-79ff-43f2-b279-7e79991f4f42",
  "tenantId": "00000000-0000-4000-a000-000000000001",
  "name": "Enterprise Support Assistant",
  "description": "Grounds customer inquiries on internal support manuals and SLAs",
  "avatar": "🤖",
  "status": "draft",
  "configVersion": 1,
  "createdAt": "2026-08-28T15:31:00.000Z",
  "updatedAt": "2026-08-28T15:31:00.000Z"
}
```

---

### Step 3: Configure Chatbot Hyperparameters & Grounding
Fine-tune prompt templates, LLM model choice, temperature, and grounding knowledge bases.

```http
PUT /api/v1/chatbots/847f767d-79ff-43f2-b279-7e79991f4f42/config HTTP/1.1
Host: 127.0.0.1:8000
Content-Type: application/json

{
  "system_prompt": "You are a professional Enterprise Support Specialist. Answer accurately using only the provided context. If the answer cannot be found in the context, state that clearly.",
  "llm_provider": "openai",
  "llm_model": "gpt-4o-mini",
  "temperature": 0.3,
  "max_tokens": 1024,
  "top_p": 1.0,
  "embedding_provider": "local",
  "embedding_model": "BAAI/bge-m3",
  "retrieval_strategy": "hybrid",
  "top_k": 5,
  "rrf_weight": 0.5,
  "reranking_enabled": false,
  "exact_cache_enabled": true,
  "semantic_cache_enabled": true,
  "semantic_cache_threshold": 0.92,
  "embedding_cache_enabled": true,
  "memory_strategy": "short-term",
  "memory_window_size": 10,
  "knowledge_base_ids": ["c1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c"]
}
```

---

### Step 4: Create Knowledge Base & Ingest Documents
If your chatbot requires domain documents for RAG:

#### 4.1 Create Knowledge Base Collection
```http
POST /api/v1/knowledge-bases HTTP/1.1
Host: 127.0.0.1:8000
Content-Type: application/json

{
  "name": "Corporate Policies & FAQ",
  "description": "Standard operating procedures and internal technical specs",
  "chunking_strategy": "recursive",
  "chunk_size": 512,
  "chunk_overlap": 50
}
```

#### 4.2 Upload Document File
```http
POST /api/v1/documents/upload HTTP/1.1
Host: 127.0.0.1:8000
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary7MA4YWxkTrZu0gW

------WebKitFormBoundary7MA4YWxkTrZu0gW
Content-Disposition: form-data; name="knowledge_base_id"

c1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c
------WebKitFormBoundary7MA4YWxkTrZu0gW
Content-Disposition: form-data; name="file"; filename="Service_Level_Agreement.pdf"
Content-Type: application/pdf

<binary PDF data>
------WebKitFormBoundary7MA4YWxkTrZu0gW--
```

---

### Step 5: Create a Conversation Session
Conversations isolate message histories and preserve multi-turn memory windows.

```http
POST /api/v1/conversations HTTP/1.1
Host: 127.0.0.1:8000
Content-Type: application/json

{
  "chatbot_id": "847f767d-79ff-43f2-b279-7e79991f4f42",
  "title": "Customer Inquiries - Tier 2 Support"
}
```

**Response (201 Created):**
```json
{
  "id": "79cbcceb-2e3c-479e-be22-9afd6f6d6986",
  "chatbotId": "847f767d-79ff-43f2-b279-7e79991f4f42",
  "title": "Customer Inquiries - Tier 2 Support",
  "messageCount": 0,
  "createdAt": "2026-08-28T15:32:00.000Z",
  "updatedAt": "2026-08-28T15:32:00.000Z"
}
```

---

### Step 6: Send Message (Non-Streaming Mode)

```http
POST /api/v1/chat HTTP/1.1
Host: 127.0.0.1:8000
Content-Type: application/json

{
  "conversationId": "79cbcceb-2e3c-479e-be22-9afd6f6d6986",
  "message": "What is the maximum response turnaround time defined in the SLA?",
  "stream": false
}
```

**Response (200 OK):**
```json
{
  "messageId": "0e894bc2-793f-4f05-9932-f96ff11e62ca",
  "content": "According to Section 4.2 of the Service Level Agreement, Tier-1 critical incidents require an initial response within 15 minutes, while standard inquiries have a maximum turnaround of 4 hours.",
  "model": "gpt-4o-mini",
  "provider": "openai",
  "promptTokens": 542,
  "completionTokens": 38,
  "totalTokens": 580,
  "citations": [
    {
      "id": "chunk_9921",
      "documentName": "Service_Level_Agreement.pdf",
      "chunkIndex": 4,
      "score": 0.942
    }
  ],
  "chunksUsed": 1
}
```

---

### Step 7: Send Message (Real-Time SSE Token Streaming)

```http
POST /api/v1/chat HTTP/1.1
Host: 127.0.0.1:8000
Content-Type: application/json
Accept: text/event-stream

{
  "conversationId": "79cbcceb-2e3c-479e-be22-9afd6f6d6986",
  "message": "Summarize our incident response protocols in three bullet points.",
  "stream": true
}
```

**Stream Response (`text/event-stream`):**
```http
HTTP/1.1 200 OK
Content-Type: text/event-stream; charset=utf-8
Cache-Control: no-cache
Connection: keep-alive
X-Accel-Buffering: no

event: token
data: {"delta": "Here "}

event: token
data: {"delta": "are "}

event: token
data: {"delta": "the "}

event: token
data: {"delta": "protocols:"}

event: done
data: {"messageId": "91a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c", "content": "Here are the protocols:\n1. Immediate triage\n2. Escalation to lead\n3. Post-mortem review.", "model": "gpt-4o-mini", "provider": "openai", "citations": [{"id": "chunk_102", "documentName": "Incident_Response.docx", "chunkIndex": 1, "score": 0.915}], "chunksUsed": 1}
```

---

## 4. Multi-Language SDK & Client Code Examples

### 4.1 Python (Async Streaming with `httpx`)

```python
import asyncio
import json
import httpx

API_BASE = "http://127.0.0.1:8000/api/v1"

async def stream_chat(conversation_id: str, prompt: str):
    async with httpx.AsyncClient(timeout=60.0) as client:
        payload = {
            "conversationId": conversation_id,
            "message": prompt,
            "stream": True,
        }
        
        async with client.stream("POST", f"{API_BASE}/chat", json=payload) as response:
            if response.status_code != 200:
                print(f"Error {response.status_code}: {await response.aread()}")
                return

            event_type = ""
            async for line in response.aiter_lines():
                if line.startswith("event: "):
                    event_type = line[7:].strip()
                elif line.startswith("data: "):
                    data_str = line[6:].strip()
                    data = json.loads(data_str)
                    
                    if event_type == "token":
                        # Print token immediately to stdout
                        print(data.get("delta", ""), end="", flush=True)
                    elif event_type == "done":
                        print("\n\n--- Citations ---")
                        for citation in data.get("citations", []):
                            print(f"- {citation['documentName']} (Chunk {citation['chunkIndex']}, Score: {citation['score']:.2f})")

# Usage
if __name__ == "__main__":
    asyncio.run(stream_chat(
        conversation_id="79cbcceb-2e3c-479e-be22-9afd6f6d6986",
        prompt="Explain our refund eligibility criteria."
    ))
```

---

### 4.2 TypeScript / JavaScript (Modern Fetch API)

```typescript
interface ChatCitation {
  id: string;
  documentName: string;
  chunkIndex: number;
  score: number;
}

interface StreamDonePayload {
  messageId: string;
  content: string;
  model: string;
  provider: string;
  citations: ChatCitation[];
}

export async function sendChatMessageStream(
  conversationId: string,
  message: string,
  onToken: (token: string) => void,
  onDone: (meta: StreamDonePayload) => void
): Promise<void> {
  const response = await fetch("http://127.0.0.1:8000/api/v1/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify({
      conversationId,
      message,
      stream: true,
    }),
  });

  if (!response.ok || !response.body) {
    throw new Error(`Chat request failed with HTTP ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    let currentEvent = "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      if (trimmed.startsWith("event:")) {
        currentEvent = trimmed.slice(6).trim();
      } else if (trimmed.startsWith("data:")) {
        const rawJson = trimmed.slice(5).trim();
        const data = JSON.parse(rawJson);

        if (currentEvent === "token" && data.delta) {
          onToken(data.delta);
        } else if (currentEvent === "done") {
          onDone(data as StreamDonePayload);
        }
      }
    }
  }
}
```

---

### 4.3 cURL (Command Line)

```bash
# Non-streaming JSON Request
curl -X POST http://127.0.0.1:8000/api/v1/chat \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "79cbcceb-2e3c-479e-be22-9afd6f6d6986",
    "message": "Summarize policy guidelines",
    "stream": false
  }'

# SSE Streaming Request
curl -N -X POST http://127.0.0.1:8000/api/v1/chat \
  -H "Content-Type: application/json" \
  -H "Accept: text/event-stream" \
  -d '{
    "conversationId": "79cbcceb-2e3c-479e-be22-9afd6f6d6986",
    "message": "Stream the summary",
    "stream": true
  }'
```

---

## 5. Error Codes & Troubleshooting

| HTTP Status | Error Type | Cause | Resolution |
| :--- | :--- | :--- | :--- |
| `400 Bad Request` | `ValueError` / Missing Reference | Invalid conversation state or nonexistent chatbot binding | Verify UUID references with `GET /api/v1/conversations/{id}` |
| `404 Not Found` | `ResourceNotFound` | Requested resource ID does not exist in the tenant database | Check IDs returned by `GET /api/v1/chatbots` or `GET /api/v1/conversations` |
| `422 Unprocessable Content` | `ValidationError` | Request payload failed Pydantic schema validation (e.g. non-UUID format) | Ensure `conversationId` is a valid RFC-4122 UUID v4 |
| `429 Too Many Requests` | `RateLimitExceeded` | Client IP exceeded 100 requests per minute | Inspect `Retry-After` header and implement exponential backoff |
| `500 Internal Server Error` | `PipelineException` | Backend vector index or LLM provider connectivity issue | Inspect FastAPI backend logs and verify `/health` endpoint status |
