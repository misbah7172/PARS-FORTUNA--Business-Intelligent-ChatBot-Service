import React, { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { Chatbot, BusinessClient } from "@/types";
import { createConversation, streamChatMessage } from "@/lib/api";
import {
  Send,
  Bot,
  User,
  Cpu,
  Loader2,
  RefreshCw,
  FileText,
  ShieldCheck,
  Code,
} from "lucide-react";
import { EmbedWidgetModal } from "./EmbedWidgetModal";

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
  const [embedModalOpen, setEmbedModalOpen] = useState(false);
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

    setMessages((prev) => [...prev, { role: "user", content: text }]);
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
          { role: "assistant", content: `Error retrieving answer: ${err.message}` },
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
    <div className="flex flex-col h-full rounded-2xl border border-white/10 bg-[#090a0f] overflow-hidden shadow-xl font-['Google_Sans',sans-serif]">
      {/* Playground Header */}
      <div className="px-5 py-3.5 border-b border-white/10 bg-[#050608] flex items-center justify-between shrink-0 font-mono">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#ccff00]/10 border border-[#ccff00]/30 text-[#ccff00] flex items-center justify-center font-bold text-sm shadow-[0_0_10px_rgba(204,255,0,0.15)]">
            <Bot size={16} />
          </div>
          <div>
            <span className="font-bold text-xs text-white block">{chatbot.name}</span>
            <span className="text-[10px] text-zinc-400">Interactive Grounded Test Console</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setEmbedModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#ccff00]/10 hover:bg-[#ccff00]/20 border border-[#ccff00]/25 text-[#ccff00] text-[11px] font-semibold transition-all cursor-pointer shadow-[0_0_8px_rgba(204,255,0,0.1)]"
            title="Get embed code snippet for your website"
          >
            <Code size={13} />
            <span>Embed Widget</span>
          </button>
          <button
            type="button"
            onClick={handleResetSession}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-[#12141c] transition-colors cursor-pointer"
            title="Reset conversation session"
          >
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs font-mono">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center text-zinc-500 space-y-2">
            <Bot size={36} className="opacity-30 text-[#ccff00]" />
            <span className="text-xs font-medium text-zinc-400">
              Ask any question to test retrieval from your attached Knowledge Base.
            </span>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {["What services are included?", "Explain the cancellation terms", "How do I start an integration?"].map((q) => (
                <button
                  key={q}
                  onClick={() => setInput(q)}
                  className="px-3 py-1.5 rounded-lg bg-[#050608] border border-white/10 text-[11px] text-zinc-300 hover:border-[#ccff00]/40 hover:text-white transition-all cursor-pointer"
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
                    ? "bg-[#ccff00] text-[#050608] font-semibold rounded-br-xs"
                    : "bg-[#050608] border border-white/10 text-zinc-200 rounded-bl-xs"
                )}
              >
                {m.content}
              </div>

              {m.citations && m.citations.length > 0 && (
                <div className="mt-2 space-y-1 w-full text-[10px]">
                  <span className="font-semibold text-[#ccff00] block">Grounding Citations:</span>
                  {m.citations.map((c: any, idx: number) => (
                    <div key={idx} className="p-1.5 rounded-lg bg-[#050608] border border-white/10 text-zinc-400 text-[10px] flex items-center gap-1.5">
                      <FileText size={12} className="text-[#ccff00] shrink-0" />
                      <span>{c.documentName || "Document"} (relevance: {((c.score || 0.95) * 100).toFixed(0)}%)</span>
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
      <form onSubmit={handleSend} className="p-3 border-t border-white/10 bg-[#050608] flex items-center gap-2 font-mono">
        <input
          type="text"
          placeholder="Ask your AI agent..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 px-3.5 py-2 text-xs rounded-lg bg-[#090a0f] border border-white/10 text-white placeholder:text-zinc-500 outline-none focus:border-[#ccff00] transition-colors"
        />
        <button
          type="submit"
          disabled={!input.trim() || streaming}
          className="p-2 rounded-lg bg-[#ccff00] hover:bg-[#d9ff33] text-[#050608] font-bold transition-all shadow-[0_0_12px_rgba(204,255,0,0.25)] disabled:opacity-50 cursor-pointer"
        >
          {streaming ? <Loader2 size={15} className="animate-spin text-[#050608]" /> : <Send size={15} />}
        </button>
      </form>

      <EmbedWidgetModal
        isOpen={embedModalOpen}
        onClose={() => setEmbedModalOpen(false)}
        chatbot={chatbot}
        activeTenant={activeTenant}
      />
    </div>
  );
}
