export interface Citation {
  id: string;
  documentName: string;
  chunkIndex: number;
  score: number;
}

export interface MessageMetrics {
  totalTokens?: number;
  promptTokens?: number;
  completionTokens?: number;
  latencyMs?: number;
  ttftMs?: number;
  cacheHit?: boolean;
  cacheLevel?: string;
  model?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "system";
  content: string;
  citations?: Citation[];
  metrics?: MessageMetrics;
  createdAt: string;
  streaming?: boolean;
}

export interface Chatbot {
  id: string;
  name: string;
  description: string;
  avatar: string;
  status: string;
  active_config_version?: number;
}

export interface Conversation {
  id: string;
  chatbotId: string;
  title: string;
  lastMessage?: string;
  messageCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface ConnectionConfig {
  apiUrl: string;
  apiKey: string;
  stream: boolean;
}

export interface HealthStatus {
  status: "ok" | "degraded";
  services?: {
    database?: string;
    qdrant?: string;
    redis?: string;
    minio?: string;
  };
}
