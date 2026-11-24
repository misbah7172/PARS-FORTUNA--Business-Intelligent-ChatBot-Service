import type {
  Chatbot,
  Conversation,
  Message,
  Citation,
  MessageMetrics,
  ConnectionConfig,
  HealthStatus,
} from "../types";

const STORAGE_KEY_CONFIG = "fortuna_chat_config";

export function getEnvConfig(): ConnectionConfig {
  const envUrl = (import.meta.env.VITE_FORTUNA_API_URL || "").trim();
  const envKey = (import.meta.env.VITE_FORTUNA_API_KEY || "").trim();
  const envStream = import.meta.env.VITE_FORTUNA_STREAM !== undefined
    ? String(import.meta.env.VITE_FORTUNA_STREAM).toLowerCase() === "true"
    : true;

  return {
    apiUrl: envUrl || "http://localhost:8000/api/v1",
    apiKey: envKey || "pf_live_default_dev_key",
    stream: envStream,
  };
}

export function getStoredConfig(): ConnectionConfig {
  const envCfg = getEnvConfig();

  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
    if (raw) {
      const parsed = JSON.parse(raw);
      // If user specified an explicit non-default API key in .env, honor it
      const hasCustomEnvKey = envCfg.apiKey && envCfg.apiKey !== "pf_live_default_dev_key";
      const resolvedKey = (hasCustomEnvKey && parsed.apiKey === "pf_live_default_dev_key")
        ? envCfg.apiKey
        : (parsed.apiKey || envCfg.apiKey);

      return {
        apiUrl: parsed.apiUrl || envCfg.apiUrl,
        apiKey: resolvedKey,
        stream: parsed.stream !== undefined ? parsed.stream : envCfg.stream,
      };
    }
  } catch (e) {
    console.warn("Failed to read stored config:", e);
  }

  return envCfg;
}

export function saveStoredConfig(config: ConnectionConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
  } catch (e) {
    console.warn("Failed to save config to localStorage:", e);
  }
}

export function resetConfigToEnv(): ConnectionConfig {
  const envCfg = getEnvConfig();
  saveStoredConfig(envCfg);
  return envCfg;
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const config = getStoredConfig();
  const normalizedBase = config.apiUrl.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${normalizedBase}${cleanPath}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (config.apiKey) {
    headers["X-API-Key"] = config.apiKey.trim();
    headers["Authorization"] = `Bearer ${config.apiKey.trim()}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "Unknown error");
    throw new Error(`API Error ${res.status}: ${errText}`);
  }

  if (res.status === 204) {
    return {} as T;
  }

  return res.json();
}

export async function checkBackendHealth(): Promise<HealthStatus> {
  return apiFetch<HealthStatus>("/health");
}

export async function listChatbots(): Promise<Chatbot[]> {
  try {
    const bots = await apiFetch<Chatbot[]>("/chatbots");
    if (bots && bots.length > 0) {
      return bots;
    }
    // Auto-create a default test chatbot if list is empty
    const created = await apiFetch<Chatbot>("/chatbots", {
      method: "POST",
      body: JSON.stringify({
        name: "PARS FORTUNA AI",
        description: "Intelligent Business RAG Agent",
        avatar: "⚡",
      }),
    });
    return [created];
  } catch (err) {
    console.warn("Could not list or create chatbot, returning fallback:", err);
    return [
      {
        id: "default",
        name: "PARS FORTUNA Default",
        description: "Local RAG Assistant",
        avatar: "🤖",
        status: "active",
      },
    ];
  }
}

export async function listConversations(chatbotId?: string): Promise<Conversation[]> {
  const path = chatbotId ? `/conversations?chatbot_id=${chatbotId}` : "/conversations";
  try {
    return await apiFetch<Conversation[]>(path);
  } catch (err) {
    console.warn("Could not list conversations:", err);
    return [];
  }
}

export async function createConversation(chatbotId: string, title = "New Chat"): Promise<Conversation> {
  try {
    return await apiFetch<Conversation>("/conversations", {
      method: "POST",
      body: JSON.stringify({ chatbot_id: chatbotId, title }),
    });
  } catch (err) {
    // If backend endpoint fails, create a local session UUID
    const localId = crypto.randomUUID();
    return {
      id: localId,
      chatbotId,
      title,
      messageCount: 0,
      createdAt: new Date().toISOString(),
    };
  }
}

export async function listMessages(conversationId: string): Promise<Message[]> {
  try {
    const raw = await apiFetch<any[]>(`/conversations/${conversationId}/messages`);
    return raw.map((m) => ({
      id: m.id || crypto.randomUUID(),
      conversationId: m.conversation_id || conversationId,
      role: m.role,
      content: m.content,
      citations: m.citations || [],
      metrics: m.metadata || {},
      createdAt: m.created_at || new Date().toISOString(),
    }));
  } catch (err) {
    console.warn("Could not load message history:", err);
    return [];
  }
}

export async function streamChat({
  conversationId,
  chatbotId,
  message,
  onToken,
  onSource,
  onDone,
  onError,
}: {
  conversationId: string;
  chatbotId?: string;
  message: string;
  onToken: (delta: string) => void;
  onSource?: (citation: Citation) => void;
  onDone: (metrics: MessageMetrics, finalContent?: string) => void;
  onError: (err: Error) => void;
}): Promise<void> {
  const config = getStoredConfig();
  const normalizedBase = config.apiUrl.replace(/\/+$/, "");
  const url = `${normalizedBase}/chat`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (config.apiKey) {
    headers["X-API-Key"] = config.apiKey.trim();
    headers["Authorization"] = `Bearer ${config.apiKey.trim()}`;
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        conversationId,
        chatbotId,
        message,
        stream: true,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "Stream request failed");
      throw new Error(`HTTP ${res.status}: ${errText}`);
    }

    if (!res.body) {
      throw new Error("Response body is null (no streaming supported)");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let accumulatedContent = "";
    const metrics: MessageMetrics = {};

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(":")) continue;

        if (trimmed.startsWith("data:")) {
          const rawData = trimmed.slice(5).trim();
          if (rawData === "[DONE]") {
            onDone(metrics, accumulatedContent);
            return;
          }

          try {
            const parsed = JSON.parse(rawData);
            const eventType = parsed.type || parsed.event;

            if (eventType === "token" && parsed.content) {
              accumulatedContent += parsed.content;
              onToken(parsed.content);
            } else if (eventType === "source" && onSource) {
              onSource({
                id: parsed.document_id || parsed.id || "",
                documentName: parsed.title || parsed.documentName || "Document",
                chunkIndex: Number(parsed.chunk_id || parsed.chunkIndex || 0),
                score: Number(parsed.score || 1.0),
              });
            } else if (eventType === "message_end") {
              metrics.totalTokens = parsed.total_tokens;
              metrics.promptTokens = parsed.prompt_tokens;
              metrics.completionTokens = parsed.completion_tokens;
              metrics.latencyMs = parsed.latency_ms;
              metrics.ttftMs = parsed.ttft_ms;
              metrics.cacheHit = parsed.cache_hit;
              metrics.cacheLevel = parsed.cache_level;
              metrics.model = parsed.model;
            }
          } catch (e) {
            console.debug("Non-JSON stream line:", trimmed);
          }
        }
      }
    }

    onDone(metrics, accumulatedContent);
  } catch (err: any) {
    onError(err instanceof Error ? err : new Error(String(err)));
  }
}

export async function sendSyncChat({
  conversationId,
  chatbotId,
  message,
}: {
  conversationId: string;
  chatbotId?: string;
  message: string;
}): Promise<{
  content: string;
  citations: Citation[];
  metrics: MessageMetrics;
}> {
  const result = await apiFetch<any>("/chat", {
    method: "POST",
    body: JSON.stringify({
      conversationId,
      chatbotId,
      message,
      stream: false,
    }),
  });

  return {
    content: result.content || "",
    citations: (result.citations || []).map((c: any) => ({
      id: c.id,
      documentName: c.documentName || "Source Document",
      chunkIndex: c.chunkIndex || 0,
      score: c.score || 1.0,
    })),
    metrics: {
      totalTokens: result.totalTokens,
      promptTokens: result.promptTokens,
      completionTokens: result.completionTokens,
      latencyMs: result.latency_ms,
      cacheHit: result.cacheHit,
      cacheLevel: result.cacheLevel,
      model: result.model,
    },
  };
}
