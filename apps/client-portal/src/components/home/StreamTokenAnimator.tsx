import React, { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Radio, Zap, CheckCircle2, Terminal, FileText, Activity } from "lucide-react";

const STREAM_SAMPLES = [
  {
    prompt: "POST /v1/chat/stream",
    tokens: [
      "Grounded ",
      "in ",
      "your ",
      "verified ",
      "data: ",
      "responses ",
      "are ",
      "streamed ",
      "via ",
      "SSE ",
      "in ",
      "<12ms ",
      "with ",
      "zero ",
      "hallucination.",
    ],
    citation: "Security_Policy_v2.pdf · p.14",
    ttft: "11.4ms",
    tokPerSec: "94.8",
  },
  {
    prompt: "POST /v1/chat/stream",
    tokens: [
      "Connected ",
      "to ",
      "tenant ",
      "VPC. ",
      "Token-by-token ",
      "SSE ",
      "generation ",
      "active ",
      "with ",
      "line-level ",
      "provenance ",
      "scores.",
    ],
    citation: "Tenant_VPC_Architecture.md",
    ttft: "10.8ms",
    tokPerSec: "98.2",
  },
];

export function StreamTokenAnimator({ className }: { className?: string }) {
  const [sampleIdx, setSampleIdx] = useState(0);
  const [visibleTokens, setVisibleTokens] = useState<string[]>([]);
  const [currentEvent, setCurrentEvent] = useState<"message_start" | "token" | "source" | "message_end">("message_start");
  const [isStreaming, setIsStreaming] = useState(true);

  const sample = STREAM_SAMPLES[sampleIdx];

  useEffect(() => {
    let tokenIndex = 0;
    setVisibleTokens([]);
    setCurrentEvent("message_start");
    setIsStreaming(true);

    const startTimeout = setTimeout(() => {
      setCurrentEvent("token");

      const interval = setInterval(() => {
        if (tokenIndex < sample.tokens.length) {
          const nextTok = sample.tokens[tokenIndex];
          setVisibleTokens((prev) => [...prev, nextTok]);
          tokenIndex++;
        } else if (tokenIndex === sample.tokens.length) {
          setCurrentEvent("source");
          tokenIndex++;
        } else {
          setCurrentEvent("message_end");
          setIsStreaming(false);
          clearInterval(interval);

          // Wait before cycling to next sample
          setTimeout(() => {
            setSampleIdx((prev) => (prev + 1) % STREAM_SAMPLES.length);
          }, 2400);
        }
      }, 75);

      return () => clearInterval(interval);
    }, 400);

    return () => clearTimeout(startTimeout);
  }, [sampleIdx]);

  return (
    <div
      className={cn(
        "rounded-2xl bg-[#050608] border border-white/[0.08] hover:border-[#ccff00]/40 p-4 sm:p-5",
        "shadow-xl shadow-black/80 transition-all duration-300 font-mono text-xs overflow-hidden relative group select-none",
        className
      )}
    >
      {/* Background Subtle Neon Wave Glow */}
      <div className="absolute -right-10 -top-10 w-40 h-40 bg-[#ccff00]/[0.05] rounded-full blur-2xl pointer-events-none group-hover:opacity-100 transition-opacity" />

      {/* Top Header Row: Live SSE Stream Badge & Waveform Equalizer */}
      <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            {isStreaming && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ccff00] opacity-75" />
            )}
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#ccff00]" />
          </span>
          <span className="text-[10px] font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Radio size={11} className={isStreaming ? "text-[#ccff00] animate-pulse" : "text-zinc-500"} />
            <span>SSE STREAM ACTIVE</span>
          </span>
        </div>

        {/* Dynamic Animated Waveform Equalizer Bars */}
        <div className="flex items-end gap-1 h-3.5 px-1.5 py-0.5 rounded bg-black/40 border border-white/5">
          <div
            className={cn(
              "w-0.5 bg-[#ccff00] rounded-full transition-all duration-150",
              isStreaming ? "h-3 animate-pulse" : "h-1 opacity-40"
            )}
          />
          <div
            className={cn(
              "w-0.5 bg-[#ccff00] rounded-full transition-all duration-200",
              isStreaming ? "h-2.5 animate-pulse delay-75" : "h-1 opacity-40"
            )}
          />
          <div
            className={cn(
              "w-0.5 bg-[#ccff00] rounded-full transition-all duration-150",
              isStreaming ? "h-3.5 animate-pulse delay-150" : "h-1 opacity-40"
            )}
          />
          <div
            className={cn(
              "w-0.5 bg-[#ccff00] rounded-full transition-all duration-200",
              isStreaming ? "h-2 animate-pulse delay-100" : "h-1 opacity-40"
            )}
          />
        </div>
      </div>

      {/* Live Event Type Pill */}
      <div className="py-2 flex items-center justify-between text-[10px] text-zinc-500">
        <div className="flex items-center gap-2">
          <span className="text-zinc-400 font-semibold">{sample.prompt}</span>
        </div>
        <span
          className={cn(
            "px-2 py-0.5 rounded-full border text-[9px] font-bold transition-all duration-200",
            currentEvent === "token"
              ? "bg-[#ccff00]/10 border-[#ccff00]/30 text-[#ccff00] shadow-[0_0_8px_rgba(204,255,0,0.2)]"
              : currentEvent === "source"
              ? "bg-sky-500/10 border-sky-500/30 text-sky-400"
              : currentEvent === "message_end"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
              : "bg-white/5 border-white/10 text-zinc-400"
          )}
        >
          event: {currentEvent}
        </span>
      </div>

      {/* Live Streamed Token Text Area */}
      <div className="min-h-[52px] sm:min-h-[58px] py-1.5 text-zinc-200 text-xs sm:text-[13px] leading-relaxed">
        <span>{visibleTokens.join("")}</span>
        {isStreaming && (
          <span className="inline-block w-1.5 h-3.5 bg-[#ccff00] ml-0.5 translate-y-0.5 animate-pulse shadow-[0_0_8px_#ccff00]" />
        )}
      </div>

      {/* Live Citation Tag (Appears when event: source fires) */}
      <div className="h-6 flex items-center">
        {(currentEvent === "source" || currentEvent === "message_end") && (
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[10px] text-zinc-400 animate-fadeIn">
            <FileText size={11} className="text-[#ccff00]" />
            <span className="text-[#ccff00] font-semibold">Citation:</span>
            <span className="text-zinc-300">{sample.citation}</span>
          </div>
        )}
      </div>

      {/* Bottom Telemetry Footer */}
      <div className="pt-2.5 mt-1 border-t border-white/[0.06] flex items-center justify-between text-[10px] text-zinc-500">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <Zap size={11} className="text-[#ccff00]" />
            <span className="text-zinc-400">TTFT:</span>
            <span className="text-[#ccff00] font-bold">{sample.ttft}</span>
          </span>
          <span className="flex items-center gap-1">
            <Activity size={11} className="text-zinc-400" />
            <span className="text-zinc-400">Speed:</span>
            <span className="text-white font-bold">{sample.tokPerSec} tok/s</span>
          </span>
        </div>
        <span className="text-emerald-400 font-bold flex items-center gap-1">
          <CheckCircle2 size={11} />
          <span>ZERO-BUFFER</span>
        </span>
      </div>
    </div>
  );
}
