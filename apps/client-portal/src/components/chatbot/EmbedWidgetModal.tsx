import React, { useState } from "react";
import {
  X,
  Copy,
  Check,
  Code,
  Globe,
  Sliders,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Palette,
  MessageSquare,
} from "lucide-react";
import type { BusinessClient, Chatbot } from "@/types";

const BRAND_PRESETS = [
  { name: "Neon Lime", hex: "#ccff00" },
  { name: "Electric Blue", hex: "#3b82f6" },
  { name: "Cyber Purple", hex: "#a855f7" },
  { name: "Emerald", hex: "#10b981" },
  { name: "Rose", hex: "#f43f5e" },
  { name: "Amber", hex: "#f59e0b" },
];

interface EmbedWidgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  chatbot: Chatbot;
  activeTenant: BusinessClient;
}

export function EmbedWidgetModal({
  isOpen,
  onClose,
  chatbot,
  activeTenant,
}: EmbedWidgetModalProps) {
  const [position, setPosition] = useState<"bottom-right" | "bottom-left">("bottom-right");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [primaryColor, setPrimaryColor] = useState<string>("#ccff00");
  const [greeting, setGreeting] = useState<string>("Hi! Have a question? Ask me anything!");
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Resolve chat host URL (defaults to localhost:5175 in dev, or deployed origin)
  const chatHost = import.meta.env.VITE_CHAT_APP_URL || "http://localhost:5175";

  const embedSnippet = `<!-- PARS FORTUNA — Live Chatbot Widget -->
<script
  src="${chatHost}/embed.js"
  data-chatbot-id="${chatbot.id}"
  data-tenant-id="${activeTenant.id}"
  data-api-key="${activeTenant.apiKey}"
  data-position="${position}"
  data-theme="${theme}"
  data-primary-color="${primaryColor}"${greeting ? `\n  data-greeting="${greeting}"` : ""}
  data-title="Chat with ${chatbot.name}"
  defer>
</script>`;

  const handleCopy = () => {
    navigator.clipboard.writeText(embedSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl rounded-2xl bg-[#090a0f] border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden font-['Google_Sans',sans-serif]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#050608]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#ccff00]/10 border border-[#ccff00]/30 text-[#ccff00] flex items-center justify-center shadow-[0_0_12px_rgba(204,255,0,0.15)]">
              <Code size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">Embed Chatbot on Website</h2>
              <p className="text-[11px] text-zinc-400">Add {chatbot.name} to any web application in 2 minutes</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5">
          {/* Customization Options */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
                <Sliders size={13} className="text-[#ccff00]" />
                Widget Screen Position
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPosition("bottom-right")}
                  className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                    position === "bottom-right"
                      ? "bg-[#ccff00]/15 border-[#ccff00] text-[#ccff00] shadow-[0_0_10px_rgba(204,255,0,0.15)]"
                      : "bg-[#050608] border-white/10 text-zinc-400 hover:text-white"
                  }`}
                >
                  Bottom Right
                </button>
                <button
                  type="button"
                  onClick={() => setPosition("bottom-left")}
                  className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                    position === "bottom-left"
                      ? "bg-[#ccff00]/15 border-[#ccff00] text-[#ccff00] shadow-[0_0_10px_rgba(204,255,0,0.15)]"
                      : "bg-[#050608] border-white/10 text-zinc-400 hover:text-white"
                  }`}
                >
                  Bottom Left
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#ccff00]" />
                Widget Theme
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                    theme === "dark"
                      ? "bg-[#ccff00]/15 border-[#ccff00] text-[#ccff00] shadow-[0_0_10px_rgba(204,255,0,0.15)]"
                      : "bg-[#050608] border-white/10 text-zinc-400 hover:text-white"
                  }`}
                >
                  Dark (Neon)
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                    theme === "light"
                      ? "bg-[#ccff00]/15 border-[#ccff00] text-[#ccff00] shadow-[0_0_10px_rgba(204,255,0,0.15)]"
                      : "bg-[#050608] border-white/10 text-zinc-400 hover:text-white"
                  }`}
                >
                  Light Clean
                </button>
              </div>
            </div>
          </div>

          {/* Brand Accent Color & Greeting Bubble */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Palette size={13} style={{ color: primaryColor }} />
                  Brand Accent Color
                </span>
                <span className="text-[11px] font-mono text-zinc-400">{primaryColor}</span>
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {BRAND_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setPrimaryColor(preset.hex)}
                    title={preset.name}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-all cursor-pointer ${
                      primaryColor.toLowerCase() === preset.hex.toLowerCase()
                        ? "border-white text-white bg-white/10 shadow-[0_0_8px_rgba(255,255,255,0.2)]"
                        : "border-white/10 text-zinc-400 bg-[#050608] hover:border-white/20 hover:text-zinc-200"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: preset.hex }}
                    />
                    <span>{preset.name}</span>
                  </button>
                ))}
                <div className="flex items-center gap-1.5 ml-auto">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer border border-white/20 bg-transparent p-0"
                    title="Custom Color"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
                <MessageSquare size={13} className="text-[#ccff00]" />
                Greeting Speech Bubble Teaser (Optional)
              </label>
              <input
                type="text"
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                placeholder="e.g. Hi there! Ask me any question about our services."
                className="w-full px-3 py-2 rounded-xl bg-[#050608] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#ccff00]/50 transition-colors"
              />
            </div>
          </div>

          {/* Code Snippet Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-300">HTML Embed Snippet</span>
              <span className="text-[10px] text-zinc-500 font-mono">Paste right before &lt;/body&gt;</span>
            </div>
            <div className="relative group rounded-xl border border-white/10 bg-[#050608] p-4 overflow-hidden">
              <pre className="font-mono text-[11px] text-[#ccff00] overflow-x-auto leading-relaxed select-all">
                {embedSnippet}
              </pre>
              <button
                type="button"
                onClick={handleCopy}
                className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold transition-all cursor-pointer shadow-md"
              >
                {copied ? (
                  <>
                    <Check size={13} className="text-[#ccff00]" />
                    <span className="text-[#ccff00]">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick Integration Guidance */}
          <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-2 text-xs text-zinc-400">
            <div className="flex items-center gap-2 text-zinc-300 font-semibold">
              <ShieldCheck size={14} className="text-[#ccff00]" />
              <span>Features Included with Embed Widget</span>
            </div>
            <ul className="grid grid-cols-2 gap-2 text-[11px] text-zinc-400 pl-4 list-disc">
              <li>Automatic tenant grounding & isolation</li>
              <li>Multi-tier response cache hits (&lt;15ms)</li>
              <li>Real-time Server-Sent Events (SSE)</li>
              <li>Full mobile viewport responsive scaling</li>
            </ul>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-white/10 bg-[#050608] flex items-center justify-between text-xs">
          <a
            href={`${chatHost}/?embed=true&bot=${chatbot.id}&tenant=${activeTenant.id}&key=${activeTenant.apiKey}&color=${encodeURIComponent(primaryColor)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-zinc-400 hover:text-[#ccff00] transition-colors"
          >
            <span>Open preview standalone</span>
            <ExternalLink size={12} />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
