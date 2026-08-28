/**
 * API client for communicating with the FastAPI backend.
 * All desktop ↔ API communication goes through this module.
 */

const API_BASE = "http://localhost:8000/api/v1";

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

// ── Chatbots ──

export interface ApiChatbot {
  id: string;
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
  temperature: number;
  max_tokens: number;
  embedding_provider: string;
  embedding_model: string;
  retrieval_strategy: string;
  top_k: number;
  reranking_enabled: boolean;
  exact_cache_enabled: boolean;
  semantic_cache_enabled: boolean;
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

