import { useState, useEffect, useCallback, useRef } from "react";
import {
  listTenants,
  createTenant,
  updateTenant,
  deleteTenant,
  regenerateTenantApiKey,
  type ApiTenant,
  type CreateTenantPayload,
  type UpdateTenantPayload,
  listChatbots,
  createChatbot,
  updateChatbot,
  deleteChatbot,
  saveChatbotConfig,
  listKnowledgeBases,
  createKnowledgeBase,
  updateKnowledgeBase,
  deleteKnowledgeBase,
  listConversations,
  createConversation,
  deleteConversation,
  listMessages,
  createMessage,
  listDocuments,
  deleteDocument,
  uploadAndProcessDocument,
  checkHealth,
  listSupportThreads,
  createSupportThread,
  getSupportMessages,
  sendSupportMessage,
  updateSupportStatus,
  type ApiSupportThread,
  type ApiSupportMessage,
  type ApiChatbot,
  type ApiKnowledgeBase,
  type ApiDocument,
  type CreateChatbotPayload,
  type UpdateChatbotPayload,
  type SaveChatbotConfigPayload,
  type CreateKBPayload,
  type UpdateKBPayload,
  type ApiConversation,
  type ApiMessage,
  type HealthStatus,
} from "@/lib/api";
import type { Chatbot, KnowledgeBase, Conversation, Message, Document, BusinessClient, SupportThread, SupportMessage } from "@/types";

// ── Helpers: map API shapes → frontend types ──

function mapApiTenant(api: ApiTenant): BusinessClient {
  return {
    id: api.id,
    name: api.name,
    slug: api.slug,
    apiKey: api.api_key || "",
    isActive: api.is_active,
    industry: api.industry || "",
    contactEmail: api.contact_email || "",
    subscriptionTier: api.subscription_tier || "pro",
    subscriptionStatus: api.subscription_status || "active",
    monthlySpend: api.monthly_spend || 0.0,
    chatbotCount: api.chatbot_count || 0,
    knowledgeBaseCount: api.knowledge_base_count || 0,
    createdAt: api.created_at,
    updatedAt: api.updated_at,
  };
}

function mapApiChatbot(api: any): Chatbot {
  const cfg = api.config || {};
  return {
    id: api.id,
    tenantId: api.tenantId || api.tenant_id,
    name: api.name,
    description: api.description || "",
    avatar: api.avatar || "🤖",
    status: api.status as Chatbot["status"],
    createdAt: api.created_at,
    updatedAt: api.updated_at,
    configVersion: api.active_config_version || 1,
    knowledgeBaseIds: api.knowledge_base_ids || [],
    config: {
      systemPrompt: cfg.systemPrompt || cfg.system_prompt || "",
      llmProvider: cfg.llmProvider || cfg.llm_provider || "mock",
      llmModel: cfg.llmModel || cfg.llm_model || "gemini-2.0-flash-exp",
      llmApiKey: cfg.llmApiKey || cfg.llm_api_key || "",
      temperature: cfg.temperature ?? 0.7,
      maxTokens: cfg.max_tokens ?? 1024,
      topP: cfg.top_p ?? 1.0,
      embeddingProvider: cfg.embedding_provider || "stub",
      embeddingModel: cfg.embedding_model || "BAAI/bge-m3",
      embeddingApiKey: cfg.embeddingApiKey || cfg.embedding_api_key || "",
      retrievalStrategy: cfg.retrieval_strategy || "hybrid",
      topK: cfg.top_k ?? 5,
      rrfWeight: cfg.rrf_weight ?? 0.5,
      rerankingEnabled: cfg.reranking_enabled ?? false,
      rerankingProvider: cfg.reranking_provider || "local",
      rerankingTopN: cfg.reranking_top_n ?? 5,
      exactCacheEnabled: cfg.exact_cache_enabled ?? true,
      exactCacheTTL: cfg.exact_cache_ttl ?? 3600,
      semanticCacheEnabled: cfg.semantic_cache_enabled ?? true,
      semanticCacheTTL: cfg.semantic_cache_ttl ?? 86400,
      semanticCacheThreshold: cfg.semantic_cache_threshold ?? 0.92,
      embeddingCacheEnabled: cfg.embedding_cache_enabled ?? true,
      embeddingCacheTTL: cfg.embedding_cache_ttl ?? 86400,
      memoryStrategy: cfg.memory_strategy || "short-term",
      memoryWindowSize: cfg.memory_window_size ?? 10,
    },
  };
}

function mapApiKB(api: any): KnowledgeBase {
  return {
    id: api.id,
    tenantId: api.tenantId || api.tenant_id,
    name: api.name,
    description: api.description || "",
    documentCount: api.document_count,
    totalChunks: api.total_chunks,
    status: api.status as KnowledgeBase["status"],
    createdAt: api.created_at,
    updatedAt: api.updated_at,
    chunkingStrategy: api.chunking_strategy,
    chunkSize: api.chunk_size,
    chunkOverlap: api.chunk_overlap,
  };
}

function mapApiMessage(m: any): Message {
  return {
    id: m.id,
    conversationId: m.conversationId || m.conversation_id,
    role: m.role as "user" | "assistant",
    content: m.content,
    citations: m.citations,
    createdAt: m.createdAt || m.created_at || new Date().toISOString(),
  };
}

// ── useTenants Hook (Business Clients) ──

export function useTenants() {
  const [tenants, setTenants] = useState<BusinessClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const data = await listTenants();
      setTenants((data || []).map(mapApiTenant));
      setError(null);
    } catch (e: any) {
      console.warn("Failed to fetch tenants from API:", e);
      setTenants([]);
      setError(e.message || "Failed to load business clients");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const add = async (payload: CreateTenantPayload) => {
    const created = await createTenant(payload);
    await refresh();
    return mapApiTenant(created);
  };

  const update = async (id: string, payload: UpdateTenantPayload) => {
    const updated = await updateTenant(id, payload);
    await refresh();
    return mapApiTenant(updated);
  };

  const remove = async (id: string) => {
    await deleteTenant(id);
    await refresh();
  };

  const regenerateKey = async (id: string) => {
    const updated = await regenerateTenantApiKey(id);
    await refresh();
    return mapApiTenant(updated);
  };

  return { tenants, loading, error, refresh, add, update, remove, regenerateKey };
}

// ── useChatbots Hook ──

export function useChatbots() {
  const [chatbots, setChatbots] = useState<Chatbot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLive, setIsLive] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const data = await listChatbots();
      setChatbots((data || []).map(mapApiChatbot));
      setIsLive(true);
      setError(null);
    } catch (e: any) {
      console.warn("Failed to fetch chatbots from API:", e);
      setChatbots([]);
      setIsLive(false);
      setError(e.message || "Failed to load chatbots");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const add = async (payload: CreateChatbotPayload) => {
    const created = await createChatbot(payload);
    await refresh();
    return mapApiChatbot(created);
  };

  const update = async (id: string, payload: UpdateChatbotPayload) => {
    const updated = await updateChatbot(id, payload);
    await refresh();
    return mapApiChatbot(updated);
  };

  const saveConfig = async (
    id: string,
    config: Chatbot["config"],
    kbIds: string[]
  ) => {
    const payload: SaveChatbotConfigPayload = {
      system_prompt: config.systemPrompt,
      llm_provider: config.llmProvider,
      llm_model: config.llmModel,
      llm_api_key: config.llmApiKey || undefined,
      temperature: config.temperature,
      max_tokens: config.maxTokens,
      embedding_provider: config.embeddingProvider,
      embedding_model: config.embeddingModel,
      embedding_api_key: config.embeddingApiKey || undefined,
      retrieval_strategy: config.retrievalStrategy,
      top_k: config.topK,
      reranking_enabled: config.rerankingEnabled,
      exact_cache_enabled: config.exactCacheEnabled,
      semantic_cache_enabled: config.semanticCacheEnabled,
      semantic_cache_threshold: config.semanticCacheThreshold ?? 0.92,
      embedding_cache_enabled: config.embeddingCacheEnabled,
      memory_strategy: config.memoryStrategy,
      memory_window_size: config.memoryWindowSize,
      knowledge_base_ids: kbIds,
    };
    await saveChatbotConfig(id, payload);
    await refresh();
  };

  const remove = async (id: string) => {
    await deleteChatbot(id);
    await refresh();
  };

  return { chatbots, loading, error, isLive, refresh, add, update, saveConfig, remove };
}

// ── useKnowledgeBases Hook ──

export function useKnowledgeBases() {
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLive, setIsLive] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const data = await listKnowledgeBases();
      setKnowledgeBases((data || []).map(mapApiKB));
      setIsLive(true);
      setError(null);
    } catch (e: any) {
      console.warn("Failed to fetch knowledge bases from API:", e);
      setKnowledgeBases([]);
      setIsLive(false);
      setError(e.message || "Failed to load knowledge bases");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const add = async (payload: CreateKBPayload) => {
    const created = await createKnowledgeBase(payload);
    await refresh();
    return mapApiKB(created);
  };

  const update = async (id: string, payload: UpdateKBPayload) => {
    await updateKnowledgeBase(id, payload);
    await refresh();
  };

  const remove = async (id: string) => {
    await deleteKnowledgeBase(id);
    await refresh();
  };

  return {
    knowledgeBases,
    loading,
    error,
    isLive,
    refresh,
    add,
    update,
    remove,
  };
}

// ── useDocuments Hook ──

export function useDocuments(knowledgeBaseId: string | null) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!knowledgeBaseId) {
      setDocuments([]);
      return;
    }
    try {
      setLoading(true);
      const data = await listDocuments(knowledgeBaseId);
      setDocuments(
        (data || []).map((d: ApiDocument) => ({
          id: d.id,
          knowledgeBaseId: d.knowledgeBaseId,
          name: d.name,
          type: d.type as any,
          size: d.size,
          status: d.status as any,
          chunks: d.chunkCount,
          error: d.errorMessage,
          uploadedAt: d.uploadedAt,
          processedAt: d.processedAt,
        }))
      );
      setError(null);
    } catch (e: any) {
      console.warn("Failed to fetch documents:", e);
      setDocuments([]);
      setError(e.message || "Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, [knowledgeBaseId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const upload = async (file: File, strategy?: string, chunkSize?: number, chunkOverlap?: number) => {
    if (!knowledgeBaseId) return;
    const res = await uploadAndProcessDocument(knowledgeBaseId, file, strategy, chunkSize, chunkOverlap);
    await refresh();
    return res;
  };

  const remove = async (id: string) => {
    await deleteDocument(id);
    await refresh();
  };

  return { documents, loading, error, refresh, upload, remove };
}

const isValidUUID = (id?: string | null): boolean =>
  !!id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

// ── useConversations Hook ──

export function useConversations(chatbotId?: string | null) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const validId = isValidUUID(chatbotId) ? chatbotId! : undefined;
      const data = await listConversations(validId);
      setConversations(
        (data || []).map((c) => ({
          id: c.id,
          chatbotId: c.chatbotId,
          title: c.title,
          lastMessage: c.lastMessage,
          messageCount: c.messageCount,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
        }))
      );
      setIsLive(true);
    } catch (e) {
      setConversations([]);
      setIsLive(false);
    } finally {
      setLoading(false);
    }
  }, [chatbotId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const add = async (cbId: string, title?: string) => {
    if (!isValidUUID(cbId)) return;
    const created = await createConversation(cbId, title);
    await refresh();
    return created;
  };

  const remove = async (id: string) => {
    if (!isValidUUID(id)) return;
    await deleteConversation(id);
    await refresh();
  };

  return { conversations, loading, isLive, refresh, add, remove };
}

// ── useMessages Hook ──

export function useMessages(conversationId?: string | null) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [isLive, setIsLive] = useState(false);

  const refresh = useCallback(async () => {
    if (!isValidUUID(conversationId)) {
      setMessages([]);
      return;
    }
    try {
      setLoading(true);
      const data = await listMessages(conversationId!);
      setMessages(
        (data || []).map((m) => ({
          id: m.id,
          conversationId: m.conversationId,
          role: m.role as "user" | "assistant",
          content: m.content,
          citations: m.citations,
          createdAt: m.createdAt,
        }))
      );
      setIsLive(true);
    } catch (e) {
      setMessages([]);
      setIsLive(false);
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const send = async (content: string) => {
    if (!isValidUUID(conversationId)) return;
    const userMsg = await createMessage(conversationId!, "user", content);
    await refresh();
    return userMsg;
  };

  return { messages, loading, isLive, refresh, send, setMessages };
}

// ── useHealth Hook ──

export function useHealth() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const data = await checkHealth();
      setHealth(data);
    } catch {
      setHealth(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { health, loading, refresh };
}

// ── Chat Hook ──

export function useChat(conversationId: string | null) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMessages = useCallback(async () => {
    if (!isValidUUID(conversationId)) {
      setMessages([]);
      return;
    }
    try {
      const apiMsgs = await listMessages(conversationId!);
      setMessages(apiMsgs.map(mapApiMessage));
    } catch (err) {
      console.error("Failed to load messages:", err);
    }
  }, [conversationId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const sendMessage = useCallback(async (text: string, stream: boolean = true) => {
    if (!conversationId || !isValidUUID(conversationId)) return;
    const cid = conversationId;
    setError(null);

    // Add user message immediately
    const userMsg: Message = {
      id: crypto.randomUUID(),
      conversationId: cid,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);

    if (stream) {
      // Streaming mode
      const assistantMsg: Message = {
        id: crypto.randomUUID(),
        conversationId: cid,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
      };
      setMessages(prev => [...prev, assistantMsg]);
      setStreaming(true);

      const { streamChatMessage } = await import("@/lib/api");
      await streamChatMessage(
        cid,
        text,
        (delta) => {
          setMessages(prev => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last.role === "assistant") {
              last.content += delta;
            }
            return [...updated];
          });
        },
        (data) => {
          setMessages(prev => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last.role === "assistant") {
              last.id = data.messageId;
              last.citations = data.citations;
            }
            return [...updated];
          });
          setStreaming(false);
        },
        (err) => {
          setError(err.message);
          setStreaming(false);
        },
      );
    } else {
      // Non-streaming mode
      try {
        const { sendChatMessage } = await import("@/lib/api");
        const response = await sendChatMessage(cid, text);
        const assistantMsg: Message = {
          id: response.messageId,
          conversationId: cid,
          role: "assistant",
          content: response.content,
          citations: response.citations,
          createdAt: new Date().toISOString(),
        };
        setMessages(prev => [...prev, assistantMsg]);
      } catch (err: any) {
        setError(err.message);
      }
    }
  }, [conversationId]);

  return { messages, streaming, error, sendMessage, loadMessages };
}

// ── Cache Stats Hook ──

export function useCacheStats(timeframe: string = "7d") {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { getCacheStats } = await import("@/lib/api");
      const data = await getCacheStats(timeframe);
      setStats(data);
    } catch (err) {
      console.error("Failed to load cache stats:", err);
    } finally {
      setLoading(false);
    }
  }, [timeframe]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { stats, loading, refresh };
}

// ── Evaluations Hook ──

export function useEvaluations() {
  const [datasets, setDatasets] = useState<any[]>([]);
  const [runs, setRuns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { listEvalDatasets, listEvalRuns } = await import("@/lib/api");
      const [ds, rs] = await Promise.all([listEvalDatasets(), listEvalRuns()]);
      setDatasets(ds);
      setRuns(rs);
    } catch (err) {
      console.error("Failed to load evaluations:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { datasets, runs, loading, refresh };
}

// ── Support Threads Hook (Admin Desk & Client Communications) ──

export function useSupportThreads(tenantId?: string) {
  const [threads, setThreads] = useState<SupportThread[]>([]);
  const [loading, setLoading] = useState(true);
  const isFirstLoad = useRef(true);

  const refresh = useCallback(async (silent = false) => {
    if (!silent && isFirstLoad.current) setLoading(true);
    try {
      const apiThreads = await listSupportThreads(tenantId);
      setThreads(apiThreads as SupportThread[]);
    } catch (err) {
      console.error("Failed to load support threads:", err);
    } finally {
      if (!silent) setLoading(false);
      isFirstLoad.current = false;
    }
  }, [tenantId]);

  useEffect(() => {
    refresh();

    // Connect to global WebSocket for instant live thread updates
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.hostname || "127.0.0.1";
    const wsUrl = `${protocol}//${host}:8000/api/v1/support/ws/global`;
    let ws: WebSocket | null = null;
    let reconnectTimeout: any = null;

    const connectWs = () => {
      try {
        ws = new WebSocket(wsUrl);
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === "thread_created" && data.thread) {
              setThreads((prev) => [data.thread, ...prev.filter((t) => t.id !== data.thread.id)]);
            } else if (data.type === "thread_updated") {
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === data.thread_id
                    ? { ...t, lastMessage: data.last_message, updatedAt: data.updated_at }
                    : t
                )
              );
            } else if (data.type === "thread_status_changed") {
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === data.thread_id ? { ...t, status: data.status } : t
                )
              );
            }
          } catch (e) {
            console.debug("WS parse error:", e);
          }
        };

        ws.onclose = () => {
          reconnectTimeout = setTimeout(connectWs, 3000);
        };
      } catch (e) {
        console.debug("WebSocket connection error:", e);
      }
    };

    connectWs();

    // Fallback silent interval poll
    const interval = setInterval(() => {
      refresh(true);
    }, 5000);

    return () => {
      clearInterval(interval);
      clearTimeout(reconnectTimeout);
      if (ws) ws.close();
    };
  }, [refresh]);

  const addThread = useCallback(async (payload: {
    tenant_id: string;
    subject: string;
    category?: string;
    priority?: string;
    initial_message: string;
    sender_name?: string;
  }) => {
    const created = await createSupportThread(payload);
    await refresh(true);
    return created;
  }, [refresh]);

  const resolveThread = useCallback(async (threadId: string, status: "open" | "in_progress" | "resolved" = "resolved") => {
    await updateSupportStatus(threadId, status);
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, status } : t))
    );
  }, []);

  return { threads, loading, refresh, addThread, resolveThread };
}

// ── Support Messages Hook with WebSocket ──

export function useSupportMessages(threadId: string | null) {
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const activeThreadIdRef = useRef(threadId);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    activeThreadIdRef.current = threadId;
  }, [threadId]);

  const refresh = useCallback(async (silent = false) => {
    if (!threadId) {
      setMessages([]);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const msgs = await getSupportMessages(threadId);
      setMessages(msgs as SupportMessage[]);
    } catch (err) {
      console.error("Failed to load support messages:", err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [threadId]);

  useEffect(() => {
    if (!threadId) {
      setMessages([]);
      return;
    }

    // Initial load
    refresh(false);

    // Connect to WebSocket for this specific thread
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.hostname || "127.0.0.1";
    const wsUrl = `${protocol}//${host}:8000/api/v1/support/ws/threads/${threadId}`;
    let ws: WebSocket | null = null;
    let reconnectTimeout: any = null;

    const connectWs = () => {
      try {
        ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === "new_message" && data.message) {
              setMessages((prev) => {
                // Avoid duplicates
                if (prev.some((m) => m.id === data.message.id)) return prev;
                return [...prev, data.message];
              });
            }
          } catch (e) {
            console.debug("WS message parse error:", e);
          }
        };

        ws.onclose = () => {
          if (activeThreadIdRef.current === threadId) {
            reconnectTimeout = setTimeout(connectWs, 3000);
          }
        };
      } catch (e) {
        console.debug("Thread WS connection error:", e);
      }
    };

    connectWs();

    // Fallback silent poll
    const interval = setInterval(() => {
      refresh(true);
    }, 4000);

    return () => {
      clearInterval(interval);
      clearTimeout(reconnectTimeout);
      if (ws) ws.close();
      wsRef.current = null;
    };
  }, [threadId, refresh]);

  const sendMessage = useCallback(async (content: string, senderType: "admin" | "client" = "admin", senderName: string = "PARS FORTUNA Support") => {
    if (!threadId || !content.trim()) return;
    const text = content.trim();

    // Optimistic message append
    const tempId = crypto.randomUUID();
    const newMsg: SupportMessage = {
      id: tempId,
      threadId,
      senderType,
      senderName,
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, newMsg]);

    // Send via WebSocket if open, else fallback to HTTP API
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(
          JSON.stringify({
            sender_type: senderType,
            sender_name: senderName,
            content: text,
          })
        );
        return;
      } catch (e) {
        console.warn("WS send failed, falling back to HTTP:", e);
      }
    }

    try {
      const created = await sendSupportMessage(threadId, {
        sender_type: senderType,
        sender_name: senderName,
        content: text,
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? (created as SupportMessage) : m))
      );
    } catch (err) {
      console.error("Failed to send support message via HTTP:", err);
    }
  }, [threadId]);

  return { messages, loading, refresh, sendMessage };
}
