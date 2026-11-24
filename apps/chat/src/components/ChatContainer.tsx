import React, { useRef, useEffect } from "react";
import { MessageBubble } from "./MessageBubble";
import { FortunaLogo } from "./FortunaLogo";
import { Sparkles, MessageSquare, Zap, ShieldCheck } from "lucide-react";
import type { Message } from "../types";

interface ChatContainerProps {
  messages: Message[];
  streaming: boolean;
  onSelectPrompt: (text: string) => void;
}

const SAMPLE_PROMPTS = [
  "What is PARS FORTUNA?",
  "How does the multi-tier cache work (L1, L2, L3)?",
  "Explain Hybrid Dense + Sparse BM25 retrieval.",
  "How does tenant isolation protect business data?",
];

export function ChatContainer({
  messages,
  streaming,
  onSelectPrompt,
}: ChatContainerProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
      <div className="max-w-4xl mx-auto h-full flex flex-col justify-between">
        {messages.length === 0 ? (
          <div className="my-auto flex flex-col items-center justify-center text-center p-6 space-y-6 max-w-xl mx-auto">
            <div className="w-16 h-16 rounded-3xl bg-[#090a0f] border border-white/10 flex items-center justify-center shadow-[0_0_35px_rgba(204,255,0,0.2)]">
              <FortunaLogo size={36} glow />
            </div>

            <div className="space-y-2">
              <h1 className="text-xl font-extrabold text-white tracking-tight">
                Welcome to the PARS FORTUNA Chat Sandbox
              </h1>
              <p className="text-xs text-neutral-400 leading-relaxed max-w-md">
                Test your knowledge bases, configure multi-tier caching, and inspect grounded citations in real time.
              </p>
            </div>

            {/* Quick Sample Prompts */}
            <div className="w-full space-y-2 pt-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 block">
                Quick Test Inquiries
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SAMPLE_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => onSelectPrompt(prompt)}
                    className="p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/10 hover:border-[#ccff00]/40 text-left text-xs text-neutral-300 hover:text-white transition-all cursor-pointer group flex items-start gap-2"
                  >
                    <Sparkles size={13} className="text-[#ccff00] mt-0.5 shrink-0 group-hover:scale-110 transition-transform" />
                    <span>{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>
    </div>
  );
}
