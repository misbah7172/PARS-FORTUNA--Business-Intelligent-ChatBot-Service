# PARS FORTUNA — Business Partner & Client Integration Handoff

**Product:** PARS FORTUNA Enterprise RAG Chatbot Service  
**Audience:** External Business Platforms, Technical Partners & Integrators  
**Version:** `v1.0.0 (FORTUNA PUBLICA)`  

---

## 1. Executive Summary & Integration Package

When onboarding a new business partner, platform, or client to use your PARS FORTUNA chatbot service, provide them with their unique **Client Integration Credentials** and **API Connectivity Details**.

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                          CLIENT CREDENTIALS HANDOFF                              │
├───────────────────────┬──────────────────────────────────────────────────────────┤
│ Base API URL          │ https://api.yourdomain.com/api/v1                        │
│ Client API Key        │ pf_live_9a8b7c6d5e4f3a2b1c0d...                          │
│ Tenant Identifier     │ 00000000-0000-4000-a000-000000000001                     │
│ Assigned Chatbot ID   │ 847f767d-79ff-43f2-b279-7e79991f4f42                     │
│ Primary Endpoint      │ POST /api/v1/chat                                        │
│ Protocol              │ HTTPS (REST & Server-Sent Events SSE)                    │
│ Rate Limit Quota      │ 100 requests/minute (Standard Tier)                      │
└───────────────────────┴──────────────────────────────────────────────────────────┘
```

---

## 2. What Information to Hand Over to the Client

### 2.1 The 4 Essential Items Every Client Needs
1. **Base API Endpoint**: Where their backend or frontend will send requests.
   - *Example:* `https://api.yourcompany.com/api/v1`
2. **Assigned `Chatbot ID`**: The dedicated AI agent created for their business, configured with their documents, system prompts, and tone of voice.
   - *Example:* `847f767d-79ff-43f2-b279-7e79991f4f42`
3. **Authentication Header**:
   - `Authorization: Bearer <API_KEY>` or `X-Tenant-ID: <TENANT_ID>`
4. **Integration Mode**:
   - **Mode A: Headless REST API** (For mobile apps, custom website backends, React/Vue frontends, or CRM bots).
   - **Mode B: Real-Time SSE Streaming** (For ChatGPT-style word-by-word streaming UI).

---

## 3. Client Integration: Step-by-Step

### Step 1: Start a User Chat Session (Create Conversation)
When an end-user opens the client's chat window, the client creates a conversation session:

```http
POST /api/v1/conversations HTTP/1.1
Host: api.yourdomain.com
Authorization: Bearer pf_live_9a8b7c6d5e4f3a2b1c0d...
Content-Type: application/json

{
  "chatbot_id": "847f767d-79ff-43f2-b279-7e79991f4f42",
  "title": "Customer Support Session"
}
```

**Client receives:**
```json
{
  "id": "79cbcceb-2e3c-479e-be22-9afd6f6d6986",
  "chatbotId": "847f767d-79ff-43f2-b279-7e79991f4f42",
  "title": "Customer Support Session",
  "createdAt": "2026-08-28T15:30:00.000Z"
}
```
*The client saves this `id` as their active `conversationId`.*

---

### Step 2: Send User Messages & Receive Answers

#### Method 1: Low-Latency Streaming Mode (Recommended for Web/Mobile UI)
Streams words in real-time as the LLM generates them.

```http
POST /api/v1/chat HTTP/1.1
Host: api.yourdomain.com
Authorization: Bearer pf_live_9a8b7c6d5e4f3a2b1c0d...
Content-Type: application/json
Accept: text/event-stream

{
  "conversationId": "79cbcceb-2e3c-479e-be22-9afd6f6d6986",
  "message": "What are your business operating hours?",
  "stream": true
}
```

**Stream Response received by Client:**
```
event: token
data: {"delta": "Our "}

event: token
data: {"delta": "business "}

event: token
data: {"delta": "hours "}

event: token
data: {"delta": "are 9 AM to 6 PM EST."}

event: done
data: {"messageId": "...", "content": "Our business hours are 9 AM to 6 PM EST.", "model": "gpt-4o-mini", "citations": [{"documentName": "Company_Policy.pdf", "chunkIndex": 2, "score": 0.94}]}
```

---

#### Method 2: Standard JSON Mode (Recommended for Server-to-Server / Slack / WhatsApp bots)
Returns the complete answer once generation finishes.

```http
POST /api/v1/chat HTTP/1.1
Host: api.yourdomain.com
Authorization: Bearer pf_live_9a8b7c6d5e4f3a2b1c0d...
Content-Type: application/json

{
  "conversationId": "79cbcceb-2e3c-479e-be22-9afd6f6d6986",
  "message": "What are your business operating hours?",
  "stream": false
}
```

**JSON Response received by Client:**
```json
{
  "messageId": "0e894bc2-793f-4f05-9932-f96ff11e62ca",
  "content": "Our business hours are Monday through Friday, 9:00 AM to 6:00 PM EST.",
  "model": "gpt-4o-mini",
  "provider": "openai",
  "citations": [
    {
      "id": "chunk_410",
      "documentName": "Company_Policy.pdf",
      "chunkIndex": 2,
      "score": 0.94
    }
  ]
}
```

---

## 4. Ready-to-Send Client Code Snippets

Provide these code snippets directly to the client's development team:

### 4.1 JavaScript / TypeScript (Frontend / Node.js)
```javascript
const API_BASE = "https://api.yourdomain.com/api/v1";
const CHATBOT_ID = "847f767d-79ff-43f2-b279-7e79991f4f42";

// 1. Create Session
async function createChatSession() {
  const res = await fetch(`${API_BASE}/conversations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chatbot_id: CHATBOT_ID, title: "Website User" })
  });
  const data = await res.json();
  return data.id; // conversationId
}

// 2. Stream Answer
async function askChatbot(conversationId, question, onChunk) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      conversationId: conversationId,
      message: question,
      stream: true
    })
  });

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const payload = JSON.parse(line.slice(6));
        if (payload.delta) onChunk(payload.delta);
      }
    }
  }
}
```

### 4.2 Python (Backend / Automation / Webhook)
```python
import requests

API_BASE = "https://api.yourdomain.com/api/v1"
CHATBOT_ID = "847f767d-79ff-43f2-b279-7e79991f4f42"

# 1. Create conversation session
conv = requests.post(f"{API_BASE}/conversations", json={
    "chatbot_id": CHATBOT_ID,
    "title": "Customer Session"
}).json()
conversation_id = conv["id"]

# 2. Ask chatbot
response = requests.post(f"{API_BASE}/chat", json={
    "conversationId": conversation_id,
    "message": "Do you offer bulk enterprise discounts?",
    "stream": False
}).json()

print("AI Response:", response["content"])
print("Citations:", response.get("citations"))
```

---

## 5. Security & SLA Guidelines for the Client

- **Data Privacy**: All query context is isolated per tenant. No customer data is shared between different chatbot instances.
- **Rate Limit Window**: 100 requests per minute per IP. Custom quota increases are available on enterprise request.
- **Latency Expectation**: 
  - **L1/L2 Cache Hit**: < 15ms
  - **Full Hybrid RAG + LLM Stream**: First token rendered within 350ms - 800ms.
- **Support & Status Probe**: Clients can monitor service availability in real time via `GET https://api.yourdomain.com/api/v1/health`.
