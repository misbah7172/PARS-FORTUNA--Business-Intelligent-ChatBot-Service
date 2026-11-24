import type {
  BusinessClient,
  KnowledgeBase,
  ClientDocument,
  Chatbot,
  ChatbotConfig,
  SupportThread,
  SupportMessage,
  ClientUsage,
} from "@/types";

// Resolve API base URL from environment (Render / Production) or fallback to local backend
const RAW_API_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
export const API_ROOT = RAW_API_URL.endsWith("/api/v1") ? RAW_API_URL.replace(/\/api\/v1$/, "") : RAW_API_URL;
export const API_BASE = RAW_API_URL.endsWith("/api/v1") ? RAW_API_URL : `${RAW_API_URL}/api/v1`;

export function getWebSocketUrl(path: string): string {
  if (import.meta.env.VITE_WS_URL) {
    const base = import.meta.env.VITE_WS_URL.replace(/\/+$/, "");
    return `${base}${path.startsWith("/") ? path : `/${path}`}`;
  }
  const isHttps = API_BASE.startsWith("https");
  const wsProtocol = isHttps ? "wss" : "ws";
  const wsHost = API_BASE.replace(/^https?:\/\//, "");
  return `${wsProtocol}://${wsHost}${path.startsWith("/") ? path : `/${path}`}`;
}

async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    let message = `API Error ${response.status}: ${response.statusText}`;
    try {
      const json = JSON.parse(errorBody);
      if (json.detail) message = json.detail;
    } catch (_) {}
    throw new Error(message);
  }

  if (response.status === 204) return {} as T;
  return response.json();
}

// ── Tenants & Onboarding ──

export async function listTenants(email?: string): Promise<BusinessClient[]> {
  const query = email ? `?email=${encodeURIComponent(email)}` : "";
  const res = await apiFetch<any[]>(`/tenants${query}`);
  return res.map((t) => ({
    id: t.id,
    name: t.name,
    slug: t.slug,
    apiKey: t.api_key || "",
    isActive: t.is_active,
    industry: t.industry || "General",
    contactEmail: t.contact_email || "",
    subscriptionTier: t.subscription_tier || "pro",
    subscriptionStatus: t.subscription_status || "active",
    monthlySpend: t.monthly_spend || 99.0,
    chatbotCount: t.chatbot_count || 1,
    knowledgeBaseCount: t.knowledge_base_count || 1,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
  }));
}

export async function onboardClient(payload: {
  business_name: string;
  slug?: string;
  contact_email?: string;
  industry?: string;
  subscription_tier?: string;
  chatbot_name?: string;
}): Promise<any> {
  return apiFetch<any>("/tenants/onboard", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getPlatformStats(): Promise<import("@/types").PlatformStats> {
  return apiFetch<import("@/types").PlatformStats>("/tenants/platform-stats");
}

export async function getTenantUsage(tenantId: string): Promise<ClientUsage> {
  return apiFetch<ClientUsage>(`/tenants/${tenantId}/usage`);
}

export async function updateSubscription(
  tenantId: string,
  tier: "starter" | "pro" | "enterprise"
): Promise<any> {
  return apiFetch<any>(`/tenants/${tenantId}/subscription`, {
    method: "PATCH",
    body: JSON.stringify({ subscription_tier: tier }),
  });
}

// ── Knowledge Bases & Documents ──

export async function listKnowledgeBases(tenantId?: string): Promise<KnowledgeBase[]> {
  const url = tenantId ? `/knowledge-bases?tenant_id=${tenantId}` : "/knowledge-bases";
  const res = await apiFetch<any[]>(url);
  return res.map((kb) => ({
    id: kb.id,
    tenantId: kb.tenant_id || kb.tenantId,
    name: kb.name,
    description: kb.description || "",
    chunkingStrategy: kb.chunking_strategy || "recursive",
    chunkSize: kb.chunk_size || 512,
    chunkOverlap: kb.chunk_overlap || 50,
    status: (kb.status || "ready") as any,
    documentCount: kb.document_count || 0,
    totalChunks: kb.total_chunks || 0,
    createdAt: kb.created_at,
    updatedAt: kb.updated_at,
  }));
}

export async function createKnowledgeBase(payload: {
  name: string;
  description: string;
  tenant_id: string;
  chunking_strategy?: string;
  chunk_size?: number;
  chunk_overlap?: number;
}): Promise<KnowledgeBase> {
  return apiFetch<KnowledgeBase>("/knowledge-bases", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listDocuments(knowledgeBaseId: string): Promise<ClientDocument[]> {
  const res = await apiFetch<any[]>(`/documents?knowledge_base_id=${knowledgeBaseId}`);
  return res.map((d) => ({
    id: d.id,
    knowledgeBaseId: d.knowledge_base_id || knowledgeBaseId,
    name: d.name,
    type: d.type,
    size: d.size,
    status: d.status as any,
    chunkCount: d.chunk_count || 0,
    uploadedAt: d.uploaded_at,
    processedAt: d.processed_at,
    errorMessage: d.error_message,
  }));
}

export async function uploadDocument(
  knowledgeBaseId: string,
  file: File
): Promise<ClientDocument> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("knowledge_base_id", knowledgeBaseId);

  const res = await apiFetch<any>("/documents/upload-and-process", {
    method: "POST",
    body: formData,
  });

  return {
    id: res.id,
    knowledgeBaseId,
    name: res.name || file.name,
    type: res.type || file.type,
    size: res.size || file.size,
    status: res.status as any,
    chunkCount: res.chunk_count || 0,
    uploadedAt: res.uploaded_at || new Date().toISOString(),
  };
}

export async function deleteDocument(docId: string): Promise<void> {
  return apiFetch<void>(`/documents/${docId}`, { method: "DELETE" });
}

// ── Chatbots ──

export async function listChatbots(tenantId?: string): Promise<Chatbot[]> {
  const url = tenantId ? `/chatbots?tenant_id=${tenantId}` : "/chatbots";
  const res = await apiFetch<any[]>(url);
  return res.map((cb) => {
    const cfg = cb.config || {};
    return {
      id: cb.id,
      tenantId: cb.tenant_id || cb.tenantId,
      name: cb.name,
      description: cb.description || "",
      avatar: cb.avatar || "⚡",
      status: (cb.status || "active") as any,
      configVersion: cb.active_config_version || 1,
      knowledgeBaseIds: cb.knowledge_base_ids || [],
      createdAt: cb.created_at,
      updatedAt: cb.updated_at,
      config: {
        systemPrompt: cfg.system_prompt || "",
        llmProvider: cfg.llm_provider || "openai",
        llmModel: cfg.llm_model || "gpt-4o-mini",
        temperature: cfg.temperature ?? 0.7,
        maxTokens: cfg.max_tokens ?? 1024,
        topP: cfg.top_p ?? 1.0,
        retrievalStrategy: cfg.retrieval_strategy || "hybrid",
        topK: cfg.top_k ?? 10,
        rrfWeight: cfg.rrf_weight ?? 0.5,
        exactCacheEnabled: cfg.exact_cache_enabled ?? true,
        semanticCacheEnabled: cfg.semantic_cache_enabled ?? true,
        memoryStrategy: cfg.memory_strategy || "short-term",
        memoryWindowSize: cfg.memory_window_size ?? 10,
      },
    };
  });
}

export async function updateChatbot(
  chatbotId: string,
  payload: { name?: string; description?: string; avatar?: string }
): Promise<any> {
  return apiFetch<any>(`/chatbots/${chatbotId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function saveChatbotConfig(
  chatbotId: string,
  config: ChatbotConfig,
  kbIds: string[]
): Promise<any> {
  return apiFetch<any>(`/chatbots/${chatbotId}/configs`, {
    method: "POST",
    body: JSON.stringify({
      system_prompt: config.systemPrompt,
      llm_provider: config.llmProvider,
      llm_model: config.llmModel,
      temperature: config.temperature,
      max_tokens: config.maxTokens,
      top_p: config.topP,
      embedding_provider: "local",
      embedding_model: "bge-m3",
      retrieval_strategy: config.retrievalStrategy,
      top_k: config.topK,
      rrf_weight: config.rrfWeight,
      exact_cache_enabled: config.exactCacheEnabled,
      semantic_cache_enabled: config.semanticCacheEnabled,
      memory_strategy: config.memoryStrategy,
      memory_window_size: config.memoryWindowSize,
      knowledge_base_ids: kbIds,
    }),
  });
}

// ── Live Interactive Test Chat & Streaming ──

export async function createConversation(chatbotId: string, title: string = "Portal Test Session"): Promise<any> {
  return apiFetch<any>("/conversations", {
    method: "POST",
    body: JSON.stringify({ chatbot_id: chatbotId, title }),
  });
}

export async function streamChatMessage(
  conversationId: string,
  message: string,
  apiKey: string,
  onDelta: (token: string) => void,
  onDone: (data: any) => void,
  onError: (err: Error) => void
): Promise<void> {
  try {
    const res = await fetch(`${API_BASE}/chat/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
        "Accept": "text/event-stream",
      },
      body: JSON.stringify({
        conversationId,
        message,
        stream: true,
      }),
    });

    if (!res.ok) {
      throw new Error(`Chat error ${res.status}: ${res.statusText}`);
    }

    const reader = res.body?.getReader();
    if (!reader) throw new Error("No readable stream received.");

    const decoder = new TextDecoder();
    let buffer = "";
    let accumulatedCitations: any[] = [];

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const raw = line.slice(6).trim();
          if (!raw) continue;
          try {
            const data = JSON.parse(raw);
            if (data.type === "token" && data.content) {
              onDelta(data.content);
            } else if (data.delta) {
              onDelta(data.delta);
            }

            if (data.type === "source") {
              accumulatedCitations.push({
                id: data.document_id,
                documentName: data.title,
                chunkIndex: parseInt(data.chunk_id) || 0,
                score: data.score,
              });
            }

            if (data.type === "message_end" || data.type === "done" || data.messageId) {
              onDone({
                messageId: data.message_id || data.messageId,
                citations: data.citations || accumulatedCitations,
                totalTokens: data.total_tokens,
                latencyMs: data.latency_ms,
                cacheHit: data.cache_hit,
              });
            }

            if (data.type === "error") {
              onError(new Error(data.message || "Streaming error"));
            }
          } catch (_) {}
        }
      }
    }
  } catch (err: any) {
    onError(err);
  }
}

// ── Support Desk & Real-time Communications ──

export async function listSupportThreads(tenantId?: string): Promise<SupportThread[]> {
  const url = tenantId ? `/support/threads?tenant_id=${tenantId}` : "/support/threads";
  return apiFetch<SupportThread[]>(url);
}

export async function createSupportThread(payload: {
  tenant_id: string;
  subject: string;
  category?: string;
  priority?: string;
  initial_message: string;
  sender_name?: string;
}): Promise<SupportThread> {
  return apiFetch<SupportThread>("/support/threads", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getSupportMessages(threadId: string): Promise<SupportMessage[]> {
  return apiFetch<SupportMessage[]>(`/support/threads/${threadId}/messages`);
}

export async function sendSupportMessage(
  threadId: string,
  payload: { sender_type: "client" | "admin"; sender_name: string; content: string }
): Promise<SupportMessage> {
  return apiFetch<SupportMessage>(`/support/threads/${threadId}/messages`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
