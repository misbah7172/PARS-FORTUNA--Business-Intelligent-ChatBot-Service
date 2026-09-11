import React, { useRef, useEffect } from "react";
import { Send, Loader2, Zap, Sparkles } from "lucide-react";

interface InputBarProps {
  value: string;
  onChange: (val: string) => void;
  onSend: () => void;
  streaming: boolean;
  disabled?: boolean;
}

export function InputBar({
  value,
  onChange,
  onSend,
  streaming,
  disabled,
}: InputBarProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        180
      )}px`;
    }
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !streaming && !disabled) {
        onSend();
      }
    }
  };

  return (
    <div className="p-4 border-t border-white/10 bg-[#07080c]/80 backdrop-blur-md">
      <div className="max-w-4xl mx-auto">
        <div className="relative rounded-2xl bg-[#090a0f] border border-white/10 focus-within:border-[#ccff00]/60 focus-within:ring-1 focus-within:ring-[#ccff00]/40 transition-all shadow-[0_4px_25px_rgba(0,0,0,0.5)]">
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything about your business documents or Fortuna platform... (Enter to send)"
            disabled={streaming || disabled}
            className="w-full px-4 py-3.5 pr-14 text-xs text-neutral-100 placeholder:text-neutral-500 bg-transparent resize-none focus:outline-none leading-relaxed"
          />

          <button
            onClick={onSend}
            disabled={!value.trim() || streaming || disabled}
            className="absolute right-2.5 bottom-2.5 w-9 h-9 rounded-xl bg-[#ccff00] text-black flex items-center justify-center font-bold hover:bg-[#b8e600] disabled:opacity-30 disabled:hover:bg-[#ccff00] shadow-[0_0_12px_rgba(204,255,0,0.2)] transition-all cursor-pointer disabled:cursor-not-allowed"
            title="Send message (Enter)"
          >
            {streaming ? (
              <Loader2 size={16} className="animate-spin text-black" />
            ) : (
              <Send size={15} />
            )}
          </button>
        </div>

        <div className="flex items-center justify-between px-2 pt-2 text-[10px] text-neutral-500">
          <div className="flex items-center gap-1.5 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ccff00]" />
            <span>Hybrid Dense + Sparse BM25 Context Grounding</span>
          </div>
          <span className="hidden sm:inline">Use Shift + Enter for a new line</span>
        </div>
      </div>
    </div>
  );
}
