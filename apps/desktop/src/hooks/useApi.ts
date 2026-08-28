import { useState, useEffect, useCallback } from "react";
import {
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
  checkHealth,
  type ApiChatbot,
  type ApiKnowledgeBase,
  type CreateChatbotPayload,
  type UpdateChatbotPayload,
  type SaveChatbotConfigPayload,
  type CreateKBPayload,
  type UpdateKBPayload,
  type ApiConversation,
  type ApiMessage,
  type HealthStatus,
} from "@/lib/api";
import type { Chatbot, KnowledgeBase, Conversation, Message } from "@/types";
import { mockChatbots, mockKnowledgeBases, mockConversations, mockMessages } from "@/mock/data";

// ── Helpers: map API shapes → frontend types ──

function mapApiChatbot(api: any): Chatbot {
  const cfg = api.config || {};
  return {
    id: api.id,
    name: api.name,
    description: api.description || "",
    avatar: api.avatar || "🤖",
    status: (api.status as Chatbot["status"]) || "draft",
    createdAt: api.created_at || new Date().toISOString(),
    updatedAt: api.updated_at || new Date().toISOString(),
    configVersion: api.active_config_version || 1,
    knowledgeBaseIds: api.knowledge_base_ids || [],
    config: {
      systemPrompt: cfg.systemPrompt || "You are a helpful assistant.",
      llmProvider: cfg.llmProvider || "openai",
      llmModel: cfg.llmModel || "gpt-4o-mini",
      temperature: cfg.temperature ?? 0.7,
      maxTokens: cfg.maxTokens ?? 1024,
      topP: cfg.topP ?? 1.0,
      embeddingProvider: cfg.embeddingProvider || "local",
      embeddingModel: cfg.embeddingModel || "bge-m3",
      retrievalStrategy: cfg.retrievalStrategy || "hybrid",
      topK: cfg.topK ?? 10,
      rrfWeight: cfg.rrfWeight ?? 0.5,
      rerankingEnabled: cfg.rerankingEnabled ?? false,
      rerankingProvider: cfg.rerankingProvider || "local",
      rerankingTopN: cfg.rerankingTopN ?? 5,
      exactCacheEnabled: cfg.exactCacheEnabled ?? true,
      exactCacheTTL: cfg.exactCacheTTL ?? 3600,
      semanticCacheEnabled: cfg.semanticCacheEnabled ?? true,
      semanticCacheTTL: cfg.semanticCacheTTL ?? 3600,
      semanticCacheThreshold: cfg.semanticCacheThreshold ?? 0.92,
      embeddingCacheEnabled: cfg.embeddingCacheEnabled ?? true,
      embeddingCacheTTL: cfg.embeddingCacheTTL ?? 86400,
      memoryStrategy: cfg.memoryStrategy || "short-term",
      memoryWindowSize: cfg.memoryWindowSize ?? 10,
    },
  };
}

function mapApiKB(api: ApiKnowledgeBase): KnowledgeBase {
  return {
    id: api.id,
    name: api.name,
    description: api.description,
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

// ── useChatbots Hook ──

export function useChatbots() {
  const [chatbots, setChatbots] = useState<Chatbot[]>(mockChatbots);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLive, setIsLive] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const data = await listChatbots();
      if (data && data.length > 0) {
        setChatbots(data.map(mapApiChatbot));
        setIsLive(true);
      } else {
        setChatbots(mockChatbots);
        setIsLive(true);
      }
      setError(null);
    } catch (e) {
      console.warn("API unreachable, using mock data:", e);
      setChatbots(mockChatbots);
      setIsLive(false);
      setError(null);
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
    await updateChatbot(id, payload);
    await refresh();
  };

  const saveConfig = async (id: string, config: any, kbIds: string[] = []) => {
    const payload: SaveChatbotConfigPayload = {
      system_prompt: config.systemPrompt,
      llm_provider: config.llmProvider,
      llm_model: config.llmModel,
      temperature: config.temperature,
      max_tokens: config.maxTokens,
      embedding_provider: config.embeddingProvider,
      embedding_model: config.embeddingModel,
      retrieval_strategy: config.retrievalStrategy,
      top_k: config.topK,
      reranking_enabled: config.rerankingEnabled,
      exact_cache_enabled: config.exactCacheEnabled,
      semantic_cache_enabled: config.semanticCacheEnabled,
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
  const [knowledgeBases, setKnowledgeBases] =
    useState<KnowledgeBase[]>(mockKnowledgeBases);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLive, setIsLive] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const data = await listKnowledgeBases();
      if (data && data.length > 0) {
        setKnowledgeBases(data.map(mapApiKB));
        setIsLive(true);
      } else {
        setKnowledgeBases(mockKnowledgeBases);
        setIsLive(true);
      }
      setError(null);
    } catch (e) {
      console.warn("API unreachable, using mock data:", e);
      setKnowledgeBases(mockKnowledgeBases);
      setIsLive(false);
      setError(null);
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

// ── useConversations Hook ──

export function useConversations(chatbotId?: string | null) {
  const [conversations, setConversations] = useState<Conversation[]>(mockConversations);
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const data = await listConversations(chatbotId || undefined);
      if (data && data.length > 0) {
        setConversations(
          data.map((c) => ({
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
      } else {
        setConversations(mockConversations);
      }
    } catch (e) {
      setConversations(mockConversations);
      setIsLive(false);
    } finally {
      setLoading(false);
    }
  }, [chatbotId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const add = async (cbId: string, title?: string) => {
    const created = await createConversation(cbId, title);
    await refresh();
    return created;
  };

  const remove = async (id: string) => {
    await deleteConversation(id);
    await refresh();
  };

  return { conversations, loading, isLive, refresh, add, remove };
}

// ── useMessages Hook ──

export function useMessages(conversationId?: string | null) {
  const [messages, setMessages] = useState<Message[]>(mockMessages);
  const [loading, setLoading] = useState(false);
  const [isLive, setIsLive] = useState(false);

  const refresh = useCallback(async () => {
    if (!conversationId) return;
    try {
      setLoading(true);
      const data = await listMessages(conversationId);
      if (data && data.length > 0) {
        setMessages(
          data.map((m) => ({
            id: m.id,
            conversationId: m.conversationId,
            role: m.role as "user" | "assistant",
            content: m.content,
            citations: m.citations,
            metadata: m.metadata,
            createdAt: m.createdAt,
          }))
        );
        setIsLive(true);
      } else {
        setMessages([]);
      }
    } catch (e) {
      setMessages(mockMessages);
      setIsLive(false);
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const send = async (content: string) => {
    if (!conversationId) return;
    const userMsg = await createMessage(conversationId, "user", content);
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

