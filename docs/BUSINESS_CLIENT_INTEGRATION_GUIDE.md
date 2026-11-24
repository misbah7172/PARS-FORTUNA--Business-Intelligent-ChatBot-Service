# PARS FORTUNA — Business Partner & Client Integration Handoff

**Product:** PARS FORTUNA Enterprise RAG Chatbot Service  
**Audience:** External Business Platforms, Technical Partners & Integrators  
**Version:** `v1.0.0 (FORTUNA PUBLICA)`  

---

## 1. Executive Summary & Integration Architecture

PARS FORTUNA provides a **Headless B2B AI-as-a-Service** platform. External businesses never access the platform administration UI; instead, each business is provisioned with an **isolated tenant partition**, **dedicated API credentials**, and an **assigned AI chatbot agent**.

### 🔒 Core Multi-Tenant Isolation Guarantees:
1. **Dedicated Client API Key**: Every business receives a unique `pf_live_<slug>_<hex>` bearer token.
2. **Dedicated Chatbot Agent**: Each business operates exclusively with its assigned `chatbot_id`.
3. **Strict Knowledge Base Grounding**: Each agent only retrieves and answers from the specific knowledge base document collections attached to that business. Cross-tenant data leakage is cryptographically impossible.

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                         CLIENT CREDENTIALS SPECIFICATION                         │
├───────────────────────┬──────────────────────────────────────────────────────────┤
│ Base API URL          │ https://api.yourdomain.com/api/v1 (or local gateway)     │
│ Client API Key        │ <YOUR_UNIQUE_CLIENT_API_KEY> (e.g. pf_live_acme_...)     │
│ Tenant Identifier     │ <YOUR_TENANT_ID> (Unique Partition UUID)                 │
│ Assigned Chatbot ID   │ <YOUR_ASSIGNED_CHATBOT_ID>                               │
│ Primary Chat Endpoint │ POST /api/v1/chat                                        │
│ Protocol              │ HTTPS (REST & Server-Sent Events SSE)                    │
│ Rate Limit Quota      │ 100 requests/minute (Configurable)                       │
└───────────────────────┴──────────────────────────────────────────────────────────┘
```

---

## 2. Information Handed Over to Each Business Client

When onboarding a new client, generate their credentials package via **Business Clients ➔ Integration Handoff**:

1. **Base API Endpoint**: Where the client's backend/frontend connects (e.g. `https://api.yourdomain.com/api/v1`).
2. **Client API Key**: Secret bearer token scoped to their isolated data partition.
3. **Assigned Chatbot ID**: The specific AI agent configured with their system instructions and attached documents.
4. **Integration Mode**:
   - **Mode A: Real-Time SSE Streaming** (For ChatGPT-style word-by-word responsive UI).
   - **Mode B: Headless JSON REST API** (For CRM bots, WhatsApp, Slack, or webhook automation).

---

## 3. Client Integration: Step-by-Step

### Step 1: Start a User Chat Session (Create Conversation)
When an end-user starts chatting on the client's platform, the client creates a conversation session:

```http
POST /api/v1/conversations HTTP/1.1
Host: api.yourdomain.com
Authorization: Bearer <YOUR_CLIENT_API_KEY>
Content-Type: application/json

{
  "chatbot_id": "<YOUR_ASSIGNED_CHATBOT_ID>",
  "title": "Customer Support Session"
}
```

**Client receives:**
```json
{
  "id": "79cbcceb-2e3c-479e-be22-9afd6f6d6986",
  "chatbotId": "<YOUR_ASSIGNED_CHATBOT_ID>",
  "title": "Customer Support Session",
  "createdAt": "2026-08-28T15:30:00.000Z"
}
```
*The client stores this `id` as `conversationId` for all subsequent messages in this session.*

---

### Step 2: Send User Messages & Receive Answers

#### Method 1: Low-Latency Streaming Mode (Recommended for Web/Mobile UI)
Streams tokens in real-time as the LLM generates them.

```http
POST /api/v1/chat HTTP/1.1
Host: api.yourdomain.com
Authorization: Bearer <YOUR_CLIENT_API_KEY>
Content-Type: application/json
Accept: text/event-stream

{
  "conversationId": "<CONVERSATION_ID>",
  "message": "What is your warranty and refund policy?",
  "stream": true
}
```

**Stream Response received by Client:**
```
event: token
data: {"delta": "All "}

event: token
data: {"delta": "purchases "}

event: token
data: {"delta": "are covered by a 30-day warranty."}

event: done
data: {"messageId": "...", "content": "All purchases are covered by a 30-day warranty.", "model": "gpt-4o-mini", "citations": [{"documentName": "Warranty_Policy.pdf", "chunkIndex": 1, "score": 0.95}]}
```

---

#### Method 2: Standard JSON Mode (Recommended for Automation / Webhooks)
Returns the full response once generation completes.

```http
POST /api/v1/chat HTTP/1.1
Host: api.yourdomain.com
Authorization: Bearer <YOUR_CLIENT_API_KEY>
Content-Type: application/json

{
  "conversationId": "<CONVERSATION_ID>",
  "message": "What is your warranty policy?",
  "stream": false
}
```

**JSON Response received by Client:**
```json
{
  "messageId": "0e894bc2-793f-4f05-9932-f96ff11e62ca",
  "content": "All purchases include a 30-day full replacement warranty.",
  "model": "gpt-4o-mini",
  "provider": "openai",
  "citations": [
    {
      "id": "chunk_410",
      "documentName": "Warranty_Policy.pdf",
      "chunkIndex": 1,
      "score": 0.95
    }
  ]
}
```

---

## 4. Ready-to-Send Client Code Snippets

### 4.1 JavaScript / TypeScript (Frontend / Node.js)
```javascript
const API_BASE = "https://api.yourdomain.com/api/v1";
const CHATBOT_ID = "<YOUR_ASSIGNED_CHATBOT_ID>";
const API_KEY = "<YOUR_CLIENT_API_KEY>";

// 1. Create Session
async function createChatSession() {
  const res = await fetch(`${API_BASE}/conversations`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ chatbot_id: CHATBOT_ID, title: "Website User" })
  });
  const data = await res.json();
  return data.id; // conversationId
}

// 2. Stream Answer in Real-time
async function askChatbot(conversationId, question, onChunk) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${API_KEY}`,
      "Content-Type": "application/json"
    },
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
        try {
          const payload = JSON.parse(line.slice(6));
          if (payload.delta) onChunk(payload.delta);
        } catch (_) {}
      }
    }
  }
}
```

### 4.2 Python (Backend / Automation / Webhook)
```python
import requests

API_BASE = "https://api.yourdomain.com/api/v1"
CHATBOT_ID = "<YOUR_ASSIGNED_CHATBOT_ID>"
API_KEY = "<YOUR_CLIENT_API_KEY>"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

# 1. Create conversation session
conv = requests.post(f"{API_BASE}/conversations", headers=headers, json={
    "chatbot_id": CHATBOT_ID,
    "title": "Customer Session"
}).json()
conversation_id = conv["id"]

# 2. Ask chatbot
response = requests.post(f"{API_BASE}/chat", headers=headers, json={
    "conversationId": conversation_id,
    "message": "Explain your capabilities.",
    "stream": False
}).json()

print("AI Response:", response["content"])
print("Citations:", response.get("citations"))
```

---

## 5. Security & Isolation Guarantee

- **Multi-Tenant Partitioning**: All embeddings, documents, and chat sessions are strictly filtered by `tenant_id` at the database and vector layer.
- **Knowledge Base Scope**: A business client's chatbot will **never** retrieve from or cite another company's uploaded documents.
- **Key Rotation**: If an API key is compromised, generate a new key with 1 click in the admin portal under **Business Clients ➔ Rotate Key**.
