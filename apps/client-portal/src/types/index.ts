export interface BusinessClient {
  id: string;
  name: string;
  slug: string;
  apiKey: string;
  isActive: boolean;
  industry: string;
  contactEmail: string;
  subscriptionTier: "starter" | "pro" | "enterprise";
  subscriptionStatus: "active" | "trialing" | "past_due";
  monthlySpend: number;
  chatbotCount: number;
  knowledgeBaseCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeBase {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  chunkingStrategy: string;
  chunkSize: number;
  chunkOverlap: number;
  status: "ready" | "processing" | "empty";
  documentCount: number;
  totalChunks: number;
  createdAt: string;
  updatedAt: string;
}

export interface ClientDocument {
  id: string;
  knowledgeBaseId: string;
  name: string;
  type: string;
  size: number;
  status: "uploaded" | "processing" | "ready" | "failed";
  chunkCount: number;
  uploadedAt: string;
  processedAt?: string;
  errorMessage?: string;
  // Live ingestion pipeline stage details
  currentStage?: "upload" | "extract" | "chunk" | "embed" | "ready";
  progressPercent?: number;
}

export interface Chatbot {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  avatar: string;
  status: "active" | "draft" | "archived";
  configVersion: number;
  knowledgeBaseIds: string[];
  config: ChatbotConfig;
  createdAt: string;
  updatedAt: string;
}

export interface ChatbotConfig {
  systemPrompt: string;
  llmProvider: string;
  llmModel: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  retrievalStrategy: "vector" | "keyword" | "hybrid";
  topK: number;
  rrfWeight: number;
  exactCacheEnabled: boolean;
  semanticCacheEnabled: boolean;
  memoryStrategy: string;
  memoryWindowSize: number;
}

export interface SupportThread {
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

export interface SupportMessage {
  id: string;
  threadId: string;
  senderType: "client" | "admin";
  senderName: string;
  content: string;
  createdAt: string;
}

export interface ClientUsage {
  tenant_id: string;
  tenant_name: string;
  subscription_tier: "free" | "starter" | "pro" | "enterprise";
  subscription_status: string;
  queries_this_month: number;
  tokens_used: number;
  input_tokens?: number;
  output_tokens?: number;
  llm_cost?: number;
  cost_saved?: number;
  cache_hit_rate?: number;
  avg_latency_ms?: number;
  vector_storage_mb: number;
  query_limit: number;
  token_limit: number;
  base_cost: number;
  estimated_total_bill: number;
  billing_cycle_ends: string;
  models_used?: Array<{
    model: string;
    requests: number;
    tokens: number;
    cost: number;
  }>;
  daily_metrics?: Array<{
    date: string;
    queries: number;
    tokens: number;
    cost: number;
  }>;
}

export interface PlatformStats {
  active_tenants: number;
  deployed_chatbots: number;
  knowledge_bases: number;
  indexed_documents: number;
  grounded_vector_chunks: number;
  total_queries_processed: number;
  uptime_percentage: number;
  average_retrieval_latency_ms: number;
}

export type PortalTab =
  | "home"
  | "overview"
  | "knowledge"
  | "chatbot"
  | "credentials"
  | "billing"
  | "support";
