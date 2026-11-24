/**
 * API client for communicating with the FastAPI backend.
 * All desktop ↔ API communication goes through this module.
 */

// Resolve API base URL from environment (Render / Docker / Custom port) or fallback to local backend
const RAW_API_URL = (
  (typeof import.meta !== "undefined" && import.meta.env && (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL)) ||
  "http://localhost:8000"
).replace(/\/+$/, "");

export const API_ROOT = RAW_API_URL.endsWith("/api/v1") ? RAW_API_URL.replace(/\/api\/v1$/, "") : RAW_API_URL;
export const API_BASE = RAW_API_URL.endsWith("/api/v1") ? RAW_API_URL : `${RAW_API_URL}/api/v1`;

// ── Generic fetch wrapper ──

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!res.ok) {
    const error = await res.text().catch(() => "Unknown error");
    throw new Error(`API ${res.status}: ${error}`);
  }

  // 204 No Content (e.g., DELETE)
  if (res.status === 204) return undefined as T;

  return res.json();
}

// ── Health ──

export interface HealthStatus {
  status: "ok" | "degraded";
  services: {
    database: "connected" | "unreachable";
    qdrant: "connected" | "unreachable";
    redis: "connected" | "unreachable";
    minio: "connected" | "unreachable";
  };
}

export async function checkHealth(): Promise<HealthStatus> {
  return apiFetch<HealthStatus>("/health");
}

// ── Tenants (Business Clients) ──

export interface ApiTenant {
  id: string;
  name: string;
  slug: string;
  api_key: string;
  is_active: boolean;
  industry: string;
  contact_email: string;
  subscription_tier?: string;
  subscription_status?: string;
  monthly_spend?: number;
  chatbot_count: number;
  knowledge_base_count: number;
  created_at: string;
  updated_at: string;
}

export interface CreateTenantPayload {
  name: string;
  slug: string;
  industry?: string;
  contact_email?: string;
  subscription_tier?: string;
}

export interface UpdateTenantPayload {
  name?: string;
  industry?: string;
  contact_email?: string;
  is_active?: boolean;
  subscription_tier?: string;
}

export async function listTenants(): Promise<ApiTenant[]> {
  return apiFetch<ApiTenant[]>("/tenants");
}

export async function getTenant(id: string): Promise<ApiTenant> {
  return apiFetch<ApiTenant>(`/tenants/${id}`);
}

export async function createTenant(payload: CreateTenantPayload): Promise<ApiTenant> {
  return apiFetch<ApiTenant>("/tenants", {
    method: "POST",
    body: JSON.stringify(payload),
  });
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

export async function getTenantUsage(tenantId: string): Promise<any> {
  return apiFetch<any>(`/tenants/${tenantId}/usage`);
}

export async function getTenantsBillingSummary(): Promise<import("@/types").PlatformBillingSummary> {
  return apiFetch<import("@/types").PlatformBillingSummary>("/tenants/billing/summary");
}

export async function updateTenantSubscription(
  tenantId: string,
  tier: string
): Promise<any> {
  return apiFetch<any>(`/tenants/${tenantId}/subscription`, {
    method: "PATCH",
    body: JSON.stringify({ subscription_tier: tier }),
  });
}

export async function updateTenant(id: string, payload: UpdateTenantPayload): Promise<ApiTenant> {
  return apiFetch<ApiTenant>(`/tenants/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteTenant(id: string): Promise<void> {
  return apiFetch<void>(`/tenants/${id}`, { method: "DELETE" });
}

export async function regenerateTenantApiKey(id: string): Promise<ApiTenant> {
  return apiFetch<ApiTenant>(`/tenants/${id}/regenerate-key`, {
    method: "POST",
  });
}

// ── Support & Client Communications ──

export interface ApiSupportThread {
  id: string;
  tenantId: string;
  tenantName?: string;
  subject: string;
  category: "technical" | "billing" | "integration" | "general";
  status: "open" | "in_progress" | "resolved";
  priority: "low" | "medium" | "high" | "urgent";
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  lastMessage?: string;
}

export interface ApiSupportMessage {
  id: string;
  threadId: string;
  senderType: "client" | "admin";
  senderName: string;
  content: string;
  createdAt: string;
}

export async function listSupportThreads(tenantId?: string): Promise<ApiSupportThread[]> {
  const url = tenantId ? `/support/threads?tenant_id=${tenantId}` : "/support/threads";
  return apiFetch<ApiSupportThread[]>(url);
}

export async function createSupportThread(payload: {
  tenant_id: string;
  subject: string;
  category?: string;
  priority?: string;
  initial_message: string;
  sender_name?: string;
}): Promise<ApiSupportThread> {
  return apiFetch<ApiSupportThread>("/support/threads", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getSupportMessages(threadId: string): Promise<ApiSupportMessage[]> {
  return apiFetch<ApiSupportMessage[]>(`/support/threads/${threadId}/messages`);
}

export async function sendSupportMessage(
  threadId: string,
  payload: { sender_type: string; sender_name: string; content: string }
): Promise<ApiSupportMessage> {
  return apiFetch<ApiSupportMessage>(`/support/threads/${threadId}/messages`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateSupportStatus(
  threadId: string,
  status: string
): Promise<ApiSupportThread> {
  return apiFetch<ApiSupportThread>(`/support/threads/${threadId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

// ── Chatbots ──

export interface ApiChatbot {
  id: string;
  tenantId?: string;
  tenant_id?: string;
  name: string;
  description: string;
  avatar: string;
  status: string;
  active_config_version: number;
  created_at: string;
  updated_at: string;
}

export interface CreateChatbotPayload {
  name: string;
  description?: string;
  avatar?: string;
  tenant_id?: string;
}

export interface UpdateChatbotPayload {
  name?: string;
  description?: string;
  avatar?: string;
  status?: string;
}

export async function listChatbots(): Promise<ApiChatbot[]> {
  return apiFetch<ApiChatbot[]>("/chatbots");
}

export async function getChatbot(id: string): Promise<ApiChatbot> {
  return apiFetch<ApiChatbot>(`/chatbots/${id}`);
}

export async function createChatbot(
  payload: CreateChatbotPayload
): Promise<ApiChatbot> {
  return apiFetch<ApiChatbot>("/chatbots", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateChatbot(
  id: string,
  payload: UpdateChatbotPayload
): Promise<ApiChatbot> {
  return apiFetch<ApiChatbot>(`/chatbots/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteChatbot(id: string): Promise<void> {
  return apiFetch<void>(`/chatbots/${id}`, { method: "DELETE" });
}

// ── Knowledge Bases ──

export interface ApiKnowledgeBase {
  id: string;
  tenantId?: string;
  tenant_id?: string;
  name: string;
  description: string;
  status: string;
  chunking_strategy: string;
  chunk_size: number;
  chunk_overlap: number;
  document_count: number;
  total_chunks: number;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface CreateKBPayload {
  name: string;
  description?: string;
  chunking_strategy?: string;
  chunk_size?: number;
  chunk_overlap?: number;
  tenant_id?: string;
}

export interface UpdateKBPayload {
  name?: string;
  description?: string;
  chunking_strategy?: string;
  chunk_size?: number;
  chunk_overlap?: number;
}

export async function listKnowledgeBases(): Promise<ApiKnowledgeBase[]> {
  return apiFetch<ApiKnowledgeBase[]>("/knowledge-bases");
}

export async function getKnowledgeBase(
  id: string
): Promise<ApiKnowledgeBase> {
  return apiFetch<ApiKnowledgeBase>(`/knowledge-bases/${id}`);
}

export async function createKnowledgeBase(
  payload: CreateKBPayload
): Promise<ApiKnowledgeBase> {
  return apiFetch<ApiKnowledgeBase>("/knowledge-bases", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateKnowledgeBase(
  id: string,
  payload: UpdateKBPayload
): Promise<ApiKnowledgeBase> {
  return apiFetch<ApiKnowledgeBase>(`/knowledge-bases/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteKnowledgeBase(id: string): Promise<void> {
  return apiFetch<void>(`/knowledge-bases/${id}`, { method: "DELETE" });
}

// ── Documents ──

export interface ApiDocument {
  id: string;
  knowledgeBaseId: string;
  name: string;
  type: string;
  size: number;
  status: string;
  chunkCount: number;
  errorMessage?: string;
  uploadedAt: string;
  processedAt?: string;
}

export interface ApiChunk {
  id: string;
  documentId: string;
  chunkIndex: number;
  content: string;
  tokenCount: number;
  metadata: Record<string, any>;
}

export async function uploadAndProcessDocument(
  knowledgeBaseId: string,
  file: File,
  strategy: string = "recursive",
  chunkSize: number = 512,
  chunkOverlap: number = 50,
): Promise<ApiDocument> {
  const formData = new FormData();
  formData.append("knowledge_base_id", knowledgeBaseId);
  formData.append("file", file);
  formData.append("strategy", strategy);
  formData.append("chunk_size", String(chunkSize));
  formData.append("chunk_overlap", String(chunkOverlap));

  const url = `${API_BASE}/documents/upload-and-process`;
  const res = await fetch(url, { method: "POST", body: formData });
  if (!res.ok) {
    const error = await res.text().catch(() => "Unknown error");
    throw new Error(`API ${res.status}: ${error}`);
  }
  return res.json();
}

export async function listDocuments(knowledgeBaseId: string): Promise<ApiDocument[]> {
  return apiFetch<ApiDocument[]>(`/documents?knowledge_base_id=${knowledgeBaseId}`);
}

export async function deleteDocument(id: string): Promise<void> {
  return apiFetch<void>(`/documents/${id}`, { method: "DELETE" });
}

export async function getDocumentChunks(
  documentId: string,
  limit: number = 50,
  offset: number = 0,
): Promise<ApiChunk[]> {
  return apiFetch<ApiChunk[]>(`/documents/${documentId}/chunks?limit=${limit}&offset=${offset}`);
}

// ── Chatbot Configuration ──

export interface SaveChatbotConfigPayload {
  system_prompt: string;
  llm_provider: string;
  llm_model: string;
  llm_api_key?: string;
  temperature: number;
  max_tokens: number;
  embedding_provider: string;
  embedding_model: string;
  embedding_api_key?: string;
  retrieval_strategy: string;
  top_k: number;
  reranking_enabled: boolean;
  exact_cache_enabled: boolean;
  semantic_cache_enabled: boolean;
  semantic_cache_threshold: number;
  embedding_cache_enabled: boolean;
  memory_strategy: string;
  memory_window_size: number;
  knowledge_base_ids: string[];
}

export async function saveChatbotConfig(
  chatbotId: string,
  payload: SaveChatbotConfigPayload
): Promise<{ chatbot_id: string; version: number; message: string }> {
  return apiFetch(`/chatbots/${chatbotId}/configs`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listChatbotConfigs(
  chatbotId: string
): Promise<any[]> {
  return apiFetch(`/chatbots/${chatbotId}/configs`);
}

// ── Conversations & Messages ──

export interface ApiConversation {
  id: string;
  chatbotId: string;
  title: string;
  lastMessage: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiMessage {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "system";
  content: string;
  citations?: any[];
  metadata?: any;
  createdAt: string;
}

export async function listConversations(chatbotId?: string): Promise<ApiConversation[]> {
  const url = chatbotId ? `/conversations?chatbot_id=${chatbotId}` : "/conversations";
  return apiFetch<ApiConversation[]>(url);
}

export async function createConversation(
  chatbotId: string,
  title: string = "New Conversation"
): Promise<ApiConversation> {
  return apiFetch<ApiConversation>("/conversations", {
    method: "POST",
    body: JSON.stringify({ chatbot_id: chatbotId, title }),
  });
}

export async function deleteConversation(id: string): Promise<void> {
  return apiFetch<void>(`/conversations/${id}`, { method: "DELETE" });
}

export async function listMessages(conversationId: string): Promise<ApiMessage[]> {
  return apiFetch<ApiMessage[]>(`/conversations/${conversationId}/messages`);
}

export async function createMessage(
  conversationId: string,
  role: "user" | "assistant",
  content: string,
  citations: any[] = [],
  metadata: any = {}
): Promise<ApiMessage> {
  return apiFetch<ApiMessage>(`/conversations/${conversationId}/messages`, {
    method: "POST",
    body: JSON.stringify({ role, content, citations, metadata }),
  });
}

// ── Chat (Phase G — SSE Streaming) ──

export interface ChatResponse {
  messageId: string;
  content: string;
  model: string;
  provider: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  citations: { id: string; documentName: string; chunkIndex: number; score: number }[];
  chunksUsed: number;
}

export async function sendChatMessage(
  conversationId: string,
  message: string,
): Promise<ChatResponse> {
  return apiFetch<ChatResponse>("/chat", {
    method: "POST",
    body: JSON.stringify({ conversationId, message, stream: false }),
  });
}

export async function streamChatMessage(
  conversationId: string,
  message: string,
  onToken: (delta: string) => void,
  onDone: (data: ChatResponse) => void,
  onError?: (error: Error) => void,
): Promise<void> {
  const url = `${API_BASE}/chat`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId, message, stream: true }),
    });

    if (!res.ok) {
      throw new Error(`Chat stream failed: ${res.status}`);
    }

    const reader = res.body?.getReader();
    if (!reader) throw new Error("No response body");

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      let collectedCitations: any[] = [];
      for (const line of lines) {
        if (line.startsWith("event: ")) {
          continue;
        }
        if (line.startsWith("data: ")) {
          try {
            const data = JSON.parse(line.slice(6));
            const token = data.content !== undefined ? data.content : data.delta;
            if (token !== undefined && token !== "") {
              onToken(token);
            }
            if (data.type === "source") {
              collectedCitations.push({
                id: data.document_id || data.id || "",
                documentName: data.title || data.documentName || "Document",
                chunkIndex: Number(data.chunk_id || data.chunkIndex || 0),
                score: Number(data.score || 1.0),
              });
            }
            const msgId = data.messageId || data.message_id;
            if (msgId !== undefined || data.type === "message_end") {
              onDone({
                messageId: msgId || "",
                content: "",
                model: data.model || "",
                provider: data.provider || "",
                promptTokens: data.prompt_tokens || data.promptTokens || 0,
                completionTokens: data.completion_tokens || data.completionTokens || 0,
                totalTokens: data.total_tokens || data.totalTokens || 0,
                citations: data.citations || collectedCitations,
                chunksUsed: (data.citations || collectedCitations).length,
                cacheHit: data.cache_hit ?? data.cacheHit ?? false,
                cacheLevel: data.cache_level || data.cacheLevel || null,
              } as ChatResponse);
            }
          } catch (e) {
            // Ignore non-JSON lines
          }
        }
      }
    }
  } catch (err) {
    if (onError) onError(err as Error);
    else throw err;
  }
}

// ── Retrieval (Phase F) ──

export interface SearchResult {
  query: string;
  strategy: string;
  context: string;
  chunks: {
    chunkId: string;
    documentId: string;
    knowledgeBaseId: string;
    content: string;
    score: number;
    chunkIndex: number;
    tokenCount: number;
    documentName: string;
    source: string;
  }[];
  citations: { id: string; documentName: string; chunkIndex: number; score: number }[];
  totalTokens: number;
  chunksUsed: number;
  chunksDropped: number;
}

export async function searchKnowledgeBases(
  query: string,
  knowledgeBaseIds: string[],
  strategy: string = "hybrid",
  topK: number = 10,
): Promise<SearchResult> {
  return apiFetch<SearchResult>("/retrieval/search", {
    method: "POST",
    body: JSON.stringify({
      query,
      knowledge_base_ids: knowledgeBaseIds,
      strategy,
      top_k: topK,
    }),
  });
}

// ── Embeddings (Phase E) ──

export interface ModelInfo {
  provider: string;
  model: string;
  dimension: number;
}

export async function getEmbeddingModelInfo(): Promise<ModelInfo> {
  return apiFetch<ModelInfo>("/embeddings/model");
}

export async function embedDocument(documentId: string): Promise<any> {
  return apiFetch<any>(`/embeddings/documents/${documentId}/embed`, {
    method: "POST",
  });
}

// ── Cache (Phase H) ──

export interface CacheStats {
  exact: { level?: string; hits: number; misses: number; hitRate: number };
  semantic: { level?: string; hits: number; misses: number; hitRate: number; threshold: number };
  totalRequests?: number;
  totalHits?: number;
  cacheHitRate?: number;
  cacheMisses?: number;
  totalTokens?: number;
  inputTokens?: number;
  outputTokens?: number;
  estimatedCost?: number;
  avgLatencyMs?: number;
}

export async function getCacheStats(timeframe: string = "7d"): Promise<CacheStats> {
  return apiFetch<CacheStats>(`/cache/stats?timeframe=${timeframe}`);
}

export async function invalidateCache(
  chatbotId: string,
  configVersion: number = 1,
): Promise<any> {
  return apiFetch<any>(
    `/cache/invalidate?chatbot_id=${chatbotId}&config_version=${configVersion}`,
    { method: "POST" },
  );
}

export async function warmupCache(): Promise<any> {
  return apiFetch<any>("/cache/warmup", { method: "POST" });
}

// ── Evaluations (Phase I) ──

export interface EvalDataset {
  id: string;
  name: string;
  description: string;
  questionCount: number;
  createdAt: string;
}

export interface EvalRun {
  id: string;
  datasetId: string;
  chatbotId: string;
  configVersion: number;
  status: string;
  metrics: any;
  createdAt: string;
  completedAt?: string;
}

export async function listEvalDatasets(): Promise<EvalDataset[]> {
  return apiFetch<EvalDataset[]>("/evaluations/datasets");
}

export async function createEvalDataset(
  name: string,
  description: string,
  questions: { question: string; expectedAnswer: string; expectedChunkIds: string[] }[],
): Promise<EvalDataset> {
  return apiFetch<EvalDataset>("/evaluations/datasets", {
    method: "POST",
    body: JSON.stringify({ name, description, questions }),
  });
}

export async function deleteEvalDataset(id: string): Promise<void> {
  return apiFetch<void>(`/evaluations/datasets/${id}`, { method: "DELETE" });
}

export async function listEvalRuns(chatbotId?: string): Promise<EvalRun[]> {
  const url = chatbotId
    ? `/evaluations/runs?chatbot_id=${chatbotId}`
    : "/evaluations/runs";
  return apiFetch<EvalRun[]>(url);
}

export async function createEvalRun(
  datasetId: string,
  chatbotId: string,
  configVersion: number = 1,
): Promise<EvalRun> {
  return apiFetch<EvalRun>("/evaluations/runs", {
    method: "POST",
    body: JSON.stringify({ datasetId, chatbotId, configVersion }),
  });
}

export async function getEvalRun(runId: string): Promise<EvalRun> {
  return apiFetch<EvalRun>(`/evaluations/runs/${runId}`);
}

export async function compareEvalRuns(runIds: string[]): Promise<{ runs: EvalRun[] }> {
  return apiFetch<{ runs: EvalRun[] }>("/evaluations/compare", {
    method: "POST",
    body: JSON.stringify({ runIds }),
  });
}

export async function getMetricsInfo(): Promise<any> {
  return apiFetch<any>("/evaluations/metrics/info");
}

// ── Seed ──

export async function seedDatabase(): Promise<any> {
  return apiFetch<any>("/seed", { method: "POST" });
}

