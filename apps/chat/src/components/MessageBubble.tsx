import React, { useState } from "react";
import {
  FileText,
  Zap,
  Check,
  Copy,
  Sparkles,
  Bot,
  User,
  Clock,
  Layers,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { Message, Citation } from "../types";

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [showCitations, setShowCitations] = useState(false);

  const isAssistant = message.role === "assistant";
  const citations = message.citations || [];
  const metrics = message.metrics;

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={`flex flex-col mb-5 animate-in fade-in duration-200 ${
        isAssistant ? "items-start" : "items-end"
      }`}
    >
      {/* Sender Tag */}
      <div className="flex items-center gap-2 mb-1.5 px-1">
        {isAssistant ? (
          <div className="flex items-center gap-1.5 text-xs text-neutral-400">
            <div className="w-5 h-5 rounded-md bg-[#ccff00]/10 border border-[#ccff00]/30 flex items-center justify-center text-[#ccff00]">
              <Sparkles size={11} />
            </div>
            <span className="font-bold text-white text-[11px] tracking-wide">PARS FORTUNA</span>
            {metrics?.model && (
              <span className="text-[10px] font-mono text-neutral-400 px-1.5 py-0.2 rounded bg-white/5 border border-white/5">
                {metrics.model}
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span className="font-bold text-neutral-300 text-[11px]">You</span>
            <div className="w-5 h-5 rounded-md bg-white/10 flex items-center justify-center text-neutral-300">
              <User size={11} />
            </div>
          </div>
        )}
      </div>

      {/* Message Body */}
      <div
        className={`relative group max-w-[90%] md:max-w-[78%] rounded-2xl p-4 text-xs leading-relaxed transition-all ${
          isAssistant
            ? "bg-[#090a0f] border border-white/10 text-neutral-100 shadow-[0_4px_20px_rgba(0,0,0,0.5)] rounded-tl-xs"
            : "bg-[#141822] border border-white/15 text-white shadow-xs rounded-tr-xs"
        }`}
      >
        <div className="whitespace-pre-wrap break-words font-normal">
          {message.content}
          {message.streaming && (
            <span className="inline-block w-1.5 h-3.5 ml-1 bg-[#ccff00] animate-pulse align-middle" />
          )}
        </div>

        {/* Copy Button */}
        {message.content && !message.streaming && (
          <button
            onClick={handleCopy}
            className="absolute top-2.5 right-2.5 p-1 rounded-md bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
            title="Copy message"
          >
            {copied ? <Check size={12} className="text-[#ccff00]" /> : <Copy size={12} />}
          </button>
        )}

        {/* Citations Panel */}
        {citations.length > 0 && (
          <div className="mt-3 pt-3 border-t border-white/10 space-y-2">
            <button
              onClick={() => setShowCitations(!showCitations)}
              className="flex items-center gap-1.5 text-[11px] font-semibold text-[#ccff00] hover:underline cursor-pointer"
            >
              <FileText size={12} />
              <span>
                {citations.length} Grounded Source{citations.length > 1 ? "s" : ""}
              </span>
              {showCitations ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>

            {showCitations && (
              <div className="space-y-1.5 pt-1">
                {citations.map((c, i) => (
                  <div
                    key={c.id || i}
                    className="p-2 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-[11px]"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="w-4 h-4 rounded bg-white/10 flex items-center justify-center font-mono text-[9px] text-neutral-300">
                        {i + 1}
                      </span>
                      <span className="font-medium text-neutral-200 truncate">{c.documentName}</span>
                      <span className="text-[10px] text-neutral-500 font-mono">chunk #{c.chunkIndex}</span>
                    </div>
                    {c.score !== undefined && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#ccff00]/10 text-[#ccff00] border border-[#ccff00]/20 font-bold shrink-0">
                        {(c.score * 100).toFixed(0)}% Match
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Telemetry Metrics Bar */}
        {isAssistant && metrics && (metrics.cacheHit !== undefined || metrics.latencyMs !== undefined) && (
          <div className="mt-3 pt-2.5 border-t border-white/5 flex flex-wrap items-center gap-2 text-[10px] font-mono text-neutral-400 select-none">
            {/* Cache Status Badge */}
            {metrics.cacheHit ? (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#ccff00]/10 text-[#ccff00] border border-[#ccff00]/25 font-bold">
                <Zap size={10} />
                <span>CACHE HIT ({metrics.cacheLevel?.toUpperCase()})</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/5 text-neutral-400 border border-white/5">
                <span>CACHE MISS (COMPUTED)</span>
              </span>
            )}

            {/* Latency */}
            {metrics.latencyMs !== undefined && (
              <span className="inline-flex items-center gap-1">
                <Clock size={10} className="text-neutral-500" />
                <span>{metrics.latencyMs.toFixed(0)}ms</span>
              </span>
            )}

            {/* Time to First Token */}
            {metrics.ttftMs !== undefined && (
              <span className="text-neutral-500">TTFT: {metrics.ttftMs.toFixed(0)}ms</span>
            )}

            {/* Tokens */}
            {metrics.totalTokens !== undefined && (
              <span className="text-neutral-500">
                {metrics.totalTokens === 0 ? "0 tokens ($0.00)" : `${metrics.totalTokens} tokens`}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
