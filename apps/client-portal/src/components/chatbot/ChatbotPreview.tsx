import React, { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { Chatbot, BusinessClient } from "@/types";
import { createConversation, streamChatMessage } from "@/lib/api";
import {
  Send,
  Bot,
  User,
  Sparkles,
  Loader2,
  RefreshCw,
  FileText,
  Copy,
  Check,
} from "lucide-react";

export function ChatbotPreview({
  chatbot,
  activeTenant,
}: {
  chatbot: Chatbot;
  activeTenant: BusinessClient;
}) {
  const [messages, setMessages] = useState<
    { role: "user" | "assistant"; content: string; citations?: any[] }[]
  >([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function initSession() {
      try {
        const conv = await createConversation(chatbot.id, "Client Portal Playground");
        if (conv?.id) setConversationId(conv.id);
      } catch (err) {
        console.error("Failed to create preview session:", err);
      }
    }
    initSession();
  }, [chatbot.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");

    let convId = conversationId;
    if (!convId) {
      const conv = await createConversation(chatbot.id, "Client Portal Playground");
      convId = conv.id;
      setConversationId(conv.id);
    }

    // Add user message
    setMessages((prev) => [...prev, { role: "user", content: text }]);

    // Add assistant placeholder
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);
    setStreaming(true);

    await streamChatMessage(
      convId,
      text,
      activeTenant.apiKey,
      (delta) => {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last.role === "assistant") {
            last.content += delta;
          }
          return [...updated];
        });
      },
      (data) => {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last.role === "assistant") {
            last.citations = data.citations;
          }
          return [...updated];
        });
        setStreaming(false);
      },
      (err) => {
        console.error("Stream error:", err);
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: `⚠️ Error retrieving answer: ${err.message}` },
        ]);
        setStreaming(false);
      }
    );
  };

  const handleResetSession = async () => {
    setMessages([]);
    const conv = await createConversation(chatbot.id, "Client Portal Playground");
    if (conv?.id) setConversationId(conv.id);
  };

  return (
    <div className="flex flex-col h-full rounded-3xl border border-border/80 bg-slate-950 overflow-hidden shadow-2xl">
      {/* Playground Header */}
      <div className="px-5 py-3.5 border-b border-border/70 bg-slate-900/90 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-base">
            {chatbot.avatar || "⚡"}
          </div>
          <div>
            <span className="font-bold text-xs text-white block">{chatbot.name}</span>
            <span className="text-[10px] text-slate-400">Interactive Grounded Test Console</span>
          </div>
        </div>

        <button
          onClick={handleResetSession}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          title="Reset conversation"
        >
          <RefreshCw size={13} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center text-slate-500 space-y-2">
            <Bot size={36} className="opacity-30 text-emerald-400" />
            <span className="text-xs font-medium text-slate-400">
              Ask any question to test retrieval from your attached Knowledge Base.
            </span>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {["What are your main services?", "Explain the warranty policy", "How do I get started?"].map((q) => (
                <button
                  key={q}
                  onClick={() => {
                    setInput(q);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 border border-border/80 text-[11px] text-slate-300 hover:border-emerald-500/50 hover:text-emerald-400 transition-all cursor-pointer"
                >
                  "{q}"
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div
              key={i}
              className={cn(
                "flex flex-col max-w-[85%]",
                m.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
              )}
            >
              <div
                className={cn(
                  "p-3.5 rounded-2xl leading-relaxed whitespace-pre-wrap shadow-sm",
                  m.role === "user"
                    ? "bg-emerald-500 text-slate-950 font-medium rounded-br-xs"
                    : "bg-slate-900 border border-border/80 text-slate-200 rounded-bl-xs"
                )}
              >
                {m.content}
              </div>

              {m.citations && m.citations.length > 0 && (
                <div className="mt-2 space-y-1 w-full text-[10px]">
                  <span className="font-semibold text-emerald-400 block">Grounding Citations:</span>
                  {m.citations.map((c: any, idx: number) => (
                    <div key={idx} className="p-1.5 rounded-lg bg-slate-900/90 border border-border/60 text-slate-400 text-[10px]">
                      📄 {c.documentName || "Document"} (relevance: {((c.score || 0.95) * 100).toFixed(0)}%)
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-3 border-t border-border/70 bg-slate-900/60 flex items-center gap-2">
        <input
          type="text"
          placeholder="Ask your AI agent..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 px-3.5 py-2 text-xs rounded-xl bg-slate-950 border border-border/80 text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || streaming}
          className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-all shadow-xs disabled:opacity-50 cursor-pointer"
        >
          {streaming ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
        </button>
      </form>
    </div>
  );
}
