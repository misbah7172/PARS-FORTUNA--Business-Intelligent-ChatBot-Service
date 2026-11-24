import React, { useState, useEffect, useCallback } from "react";
import { Header } from "./components/Header";
import { Sidebar } from "./components/Sidebar";
import { ChatContainer } from "./components/ChatContainer";
import { InputBar } from "./components/InputBar";
import { CredentialsModal } from "./components/CredentialsModal";
import {
  getStoredConfig,
  checkBackendHealth,
  listChatbots,
  listConversations,
  createConversation,
  listMessages,
  streamChat,
  sendSyncChat,
} from "./lib/api";
import type {
  Chatbot,
  Conversation,
  Message,
  Citation,
  MessageMetrics,
  ConnectionConfig,
} from "./types";

export function App() {
  const urlParams = new URLSearchParams(window.location.search);
  const isEmbedded = urlParams.get("embed") === "true";
  const urlBotId = urlParams.get("bot");
  const urlApiKey = urlParams.get("key");
  const urlApiUrl = urlParams.get("api");
  const urlColor = urlParams.get("color");

  // Dynamic Theme & Brand Accent Color Injection
  useEffect(() => {
    if (urlColor) {
      document.documentElement.style.setProperty("--primary-accent", urlColor);
    }
  }, [urlColor]);

  const [config, setConfig] = useState<ConnectionConfig>(() => {
    const stored = getStoredConfig();
    if (urlApiUrl || urlApiKey) {
      return {
        ...stored,
        apiUrl: urlApiUrl || stored.apiUrl,
        apiKey: urlApiKey || stored.apiKey,
      };
    }
    return stored;
  });
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [credentialsOpen, setCredentialsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [chatbots, setChatbots] = useState<Chatbot[]>([]);
  const [selectedBotId, setSelectedBotId] = useState<string>(urlBotId || "");

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>("");

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [streaming, setStreaming] = useState(false);

  // 1. Initial Health Check & Load Chatbots
  useEffect(() => {
    async function init() {
      try {
        await checkBackendHealth();
        setIsBackendConnected(true);
      } catch (err) {
        setIsBackendConnected(false);
      }

      const bots = await listChatbots();
      setChatbots(bots);
      if (urlBotId && bots.some((b) => b.id === urlBotId)) {
        setSelectedBotId(urlBotId);
      } else if (bots.length > 0 && !selectedBotId) {
        setSelectedBotId(bots[0].id);
      }
    }
    init();
  }, [config.apiUrl, urlBotId]);

  // 2. Load Conversations when Bot changes
  useEffect(() => {
    if (!selectedBotId) return;

    async function loadConvs() {
      const convs = await listConversations(selectedBotId);
      setConversations(convs);
      if (convs.length > 0) {
        setActiveConvId(convs[0].id);
      } else {
        // Create initial session
        const newConv = await createConversation(selectedBotId, "New Session");
        setConversations([newConv]);
        setActiveConvId(newConv.id);
      }
    }
    loadConvs();
  }, [selectedBotId]);

  // 3. Load Messages when Active Conversation changes
  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }

    async function loadMsgs() {
      const msgs = await listMessages(activeConvId);
      setMessages(msgs);
    }
    loadMsgs();
  }, [activeConvId]);

  // Handle New Chat Creation
  const handleNewChat = async () => {
    if (!selectedBotId) return;
    const newConv = await createConversation(
      selectedBotId,
      `Session #${conversations.length + 1}`
    );
    setConversations((prev) => [newConv, ...prev]);
    setActiveConvId(newConv.id);
    setMessages([]);
  };

  // Handle Send Message
  const handleSendMessage = async () => {
    const text = inputValue.trim();
    if (!text || streaming) return;

    let convId = activeConvId;
    if (!convId) {
      const newConv = await createConversation(selectedBotId || "default", "New Chat");
      setConversations((prev) => [newConv, ...prev]);
      setActiveConvId(newConv.id);
      convId = newConv.id;
    }

    setInputValue("");

    // Add user message
    const userMsg: Message = {
      id: crypto.randomUUID(),
      conversationId: convId,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);

    const assistantMsgId = crypto.randomUUID();
    const assistantMsg: Message = {
      id: assistantMsgId,
      conversationId: convId,
      role: "assistant",
      content: "",
      citations: [],
      metrics: {},
      createdAt: new Date().toISOString(),
      streaming: config.stream,
    };

    setMessages((prev) => [...prev, assistantMsg]);
    setStreaming(true);

    if (config.stream) {
      // ── Stream Mode (SSE) ──
      await streamChat({
        conversationId: convId,
        chatbotId: selectedBotId,
        message: text,
        onToken: (delta) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId ? { ...m, content: m.content + delta } : m
            )
          );
        },
        onSource: (citation) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    citations: [...(m.citations || []), citation],
                  }
                : m
            )
          );
        },
        onDone: (metrics, finalContent) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    content: finalContent || m.content,
                    metrics,
                    streaming: false,
                  }
                : m
            )
          );
          setStreaming(false);
        },
        onError: (err) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    content: `Error: ${err.message}`,
                    streaming: false,
                  }
                : m
            )
          );
          setStreaming(false);
        },
      });
    } else {
      // ── Sync JSON Mode ──
      try {
        const res = await sendSyncChat({
          conversationId: convId,
          chatbotId: selectedBotId,
          message: text,
        });

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: res.content,
                  citations: res.citations,
                  metrics: res.metrics,
                  streaming: false,
                }
              : m
          )
        );
      } catch (err: any) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: `Failed to generate response: ${err.message}`,
                  streaming: false,
                }
              : m
          )
        );
      } finally {
        setStreaming(false);
      }
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#050608] text-white overflow-hidden font-sans select-text">
      {/* Top Header */}
      <Header
        chatbots={chatbots}
        selectedBotId={selectedBotId}
        onSelectBot={setSelectedBotId}
        onOpenCredentials={() => setCredentialsOpen(true)}
        onNewChat={handleNewChat}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        isBackendConnected={isBackendConnected}
        isEmbedded={isEmbedded}
        onCloseWidget={() => {
          if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: "fortuna:close" }, "*");
          }
        }}
      />

      {/* Main Workspace Layout */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Conversation Sidebar */}
        <Sidebar
          conversations={conversations}
          activeConvId={activeConvId}
          onSelectConv={setActiveConvId}
          onNewChat={handleNewChat}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {/* Center Chat Viewport */}
        <main className="flex-1 flex flex-col h-full overflow-hidden bg-[#050608]">
          <ChatContainer
            messages={messages}
            streaming={streaming}
            onSelectPrompt={(text) => {
              setInputValue(text);
            }}
          />

          <InputBar
            value={inputValue}
            onChange={setInputValue}
            onSend={handleSendMessage}
            streaming={streaming}
            disabled={!isBackendConnected}
          />
        </main>
      </div>

      {/* Credentials Modal */}
      <CredentialsModal
        isOpen={credentialsOpen}
        onClose={() => setCredentialsOpen(false)}
        onConfigSaved={(newCfg) => {
          setConfig(newCfg);
          checkBackendHealth()
            .then(() => setIsBackendConnected(true))
            .catch(() => setIsBackendConnected(false));
        }}
      />
    </div>
  );
}
