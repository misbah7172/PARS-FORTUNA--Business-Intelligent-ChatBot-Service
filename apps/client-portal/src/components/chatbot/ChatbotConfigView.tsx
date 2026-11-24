import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient, Chatbot, KnowledgeBase, ChatbotConfig } from "@/types";
import { saveChatbotConfig, updateChatbot } from "@/lib/api";
import { ChatbotPreview } from "./ChatbotPreview";
import {
  Bot,
  Sliders,
  Database,
  Cpu,
  Save,
  Check,
  Loader2,
  Layers,
  ShieldCheck,
} from "lucide-react";

export function ChatbotConfigView({
  activeTenant,
  chatbots,
  knowledgeBases,
  onRefreshBots,
}: {
  activeTenant: BusinessClient;
  chatbots: Chatbot[];
  knowledgeBases: KnowledgeBase[];
  onRefreshBots: () => Promise<void>;
}) {
  const activeBot = chatbots[0];

  const [name, setName] = useState(activeBot?.name || `${activeTenant.name} Assistant`);
  const [description, setDescription] = useState(activeBot?.description || "");
  const [avatar, setAvatar] = useState(activeBot?.avatar || "bot");

  const [systemPrompt, setSystemPrompt] = useState(activeBot?.config?.systemPrompt || "");
  const [llmModel, setLlmModel] = useState(activeBot?.config?.llmModel || "gpt-4o-mini");
  const [temperature, setTemperature] = useState(activeBot?.config?.temperature ?? 0.7);
  const [topK, setTopK] = useState(activeBot?.config?.topK ?? 10);
  const [selectedKbIds, setSelectedKbIds] = useState<string[]>(activeBot?.knowledgeBaseIds || []);

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (activeBot) {
      setName(activeBot.name);
      setDescription(activeBot.description);
      setAvatar(activeBot.avatar);
      setSystemPrompt(activeBot.config.systemPrompt);
      setLlmModel(activeBot.config.llmModel);
      setTemperature(activeBot.config.temperature);
      setTopK(activeBot.config.topK);
      setSelectedKbIds(activeBot.knowledgeBaseIds || knowledgeBases.map((kb) => kb.id));
    }
  }, [activeBot, knowledgeBases]);

  const handleToggleKb = (kbId: string) => {
    setSelectedKbIds((prev) =>
      prev.includes(kbId) ? prev.filter((id) => id !== kbId) : [...prev, kbId]
    );
  };

  const handleSave = async () => {
    if (!activeBot) return;
    setSaving(true);
    try {
      await updateChatbot(activeBot.id, { name, description, avatar });
      const updatedConfig: ChatbotConfig = {
        ...activeBot.config,
        systemPrompt,
        llmModel,
        temperature,
        topK,
      };
      await saveChatbotConfig(activeBot.id, updatedConfig, selectedKbIds);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
      await onRefreshBots();
    } catch (err) {
      console.error("Failed to save config:", err);
    } finally {
      setSaving(false);
    }
  };

  const applyTonePreset = (tone: "support" | "concise" | "technical" | "sales") => {
    const presets = {
      support: `You are the official customer support representative for ${activeTenant.name}. Be polite, professional, and answer questions thoroughly based strictly on the company documentation. If unsure, offer to connect with human support.`,
      concise: `You are a concise business assistant for ${activeTenant.name}. Provide direct, brief, bullet-pointed answers grounded strictly on the attached knowledge base. Avoid conversational fluff.`,
      technical: `You are a technical solutions architect for ${activeTenant.name}. Provide precise, in-depth architectural and code solutions with exact citations from the uploaded technical manuals.`,
      sales: `You are an expert product specialist for ${activeTenant.name}. Highlight product value, pricing advantages, and guide customers toward solutions based on our official service offerings.`,
    };
    setSystemPrompt(presets[tone]);
  };

  if (!activeBot) {
    return (
      <div className="p-12 text-center text-zinc-400 font-mono">
        <Loader2 size={24} className="animate-spin mx-auto mb-2 text-[#ccff00]" />
        <span>Loading assigned chatbot configuration...</span>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-fade-in font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl lg:text-2xl font-extrabold text-white">
              Agent Configuration &amp; Hyperparameters
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#12141c] text-[#ccff00] border border-white/10 font-semibold uppercase">
              VERSION {activeBot.configVersion}
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Configure how your business AI agent represents your brand, select grounded document collections, and test in real time.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className={cn(
            "flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-md cursor-pointer disabled:opacity-50 font-mono",
            savedSuccess
              ? "bg-[#10b981] text-[#050608]"
              : "bg-[#ccff00] hover:bg-[#d9ff33] text-[#050608] shadow-[0_0_15px_rgba(204,255,0,0.25)] hover:shadow-[0_0_22px_rgba(204,255,0,0.4)]"
          )}
        >
          {saving ? (
            <Loader2 size={15} className="animate-spin" />
          ) : savedSuccess ? (
            <Check size={15} />
          ) : (
            <Save size={15} />
          )}
          <span>{savedSuccess ? "Published Live" : saving ? "Publishing..." : "Save & Publish"}</span>
        </button>
      </div>

      {/* Main Grid: Left Editor + Right Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Form Editor */}
        <div className="lg:col-span-7 space-y-6">
          {/* Identity Card */}
          <div className="p-6 rounded-2xl border border-white/10 bg-[#090a0f] space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 font-mono">
              <Bot size={16} className="text-[#ccff00]" />
              <span>Agent Identity &amp; Designation</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
              <div>
                <label className="block font-semibold text-zinc-300 mb-1">Agent Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-white outline-none focus:border-[#ccff00] font-medium transition-colors"
                />
              </div>

              <div>
                <label className="block font-semibold text-zinc-300 mb-1">Status Designation</label>
                <div className="px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-emerald-400 font-mono flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>ACTIVE INSTANCE</span>
                </div>
              </div>
            </div>
          </div>

          {/* System Instructions Prompt Card */}
          <div className="p-6 rounded-2xl border border-white/10 bg-[#090a0f] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 font-mono">
                <Cpu size={16} className="text-[#ccff00]" />
                <span>System Instructions &amp; Persona</span>
              </h3>
            </div>

            {/* Persona Preset Buttons */}
            <div className="space-y-1.5 font-mono">
              <span className="text-[11px] text-zinc-400 font-medium">Standard Persona Presets:</span>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "support", label: "Customer Support" },
                  { id: "concise", label: "Concise & Direct" },
                  { id: "technical", label: "Technical Specialist" },
                  { id: "sales", label: "Product & Solutions" },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyTonePreset(p.id as any)}
                    className="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-[#050608] hover:bg-[#12141c] border border-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  >
                    + {p.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={6}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="Define instructions, tone of voice, greeting messages, and rules..."
              className="w-full p-4 text-xs font-mono rounded-xl bg-[#050608] border border-white/10 text-zinc-200 outline-none focus:border-[#ccff00] leading-relaxed resize-none transition-colors"
            />
          </div>

          {/* LLM Model & Hyperparameters Card */}
          <div className="p-6 rounded-2xl border border-white/10 bg-[#090a0f] space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 font-mono">
              <Sliders size={16} className="text-[#ccff00]" />
              <span>Model Selection &amp; Hyperparameters</span>
            </h3>

            <div className="space-y-4 text-xs font-mono">
              <div>
                <label className="block font-semibold text-zinc-300 mb-1">LLM Engine</label>
                <select
                  value={llmModel}
                  onChange={(e) => setLlmModel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-white outline-none focus:border-[#ccff00] font-medium transition-colors"
                >
                  <option value="gpt-4o-mini">OpenAI GPT-4o Mini (High Speed &amp; Cost Efficient)</option>
                  <option value="gpt-4o">OpenAI GPT-4o (Complex Reasoning)</option>
                  <option value="claude-3-5-sonnet-20241022">Anthropic Claude 3.5 Sonnet</option>
                  <option value="gemini-1.5-pro">Google Gemini 1.5 Pro</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between font-semibold text-zinc-300 mb-1.5">
                  <span>Temperature: <span className="font-mono text-[#ccff00]">{temperature}</span></span>
                  <span className="text-[10px] text-zinc-500 font-mono">0.0 (Strict Grounding) ➔ 1.0 (Creative)</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full accent-[#ccff00]"
                />
              </div>

              <div>
                <div className="flex justify-between font-semibold text-zinc-300 mb-1.5">
                  <span>Top-K Context Chunks: <span className="font-mono text-[#ccff00]">{topK}</span></span>
                  <span className="text-[10px] text-zinc-500 font-mono">Number of document excerpts retrieved</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={20}
                  step={1}
                  value={topK}
                  onChange={(e) => setTopK(parseInt(e.target.value))}
                  className="w-full accent-[#ccff00]"
                />
              </div>
            </div>
          </div>

          {/* Grounding Knowledge Bases Selection */}
          <div className="p-6 rounded-2xl border border-white/10 bg-[#090a0f] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 font-mono">
                <Database size={16} className="text-[#ccff00]" />
                <span>Grounded Knowledge Base Collections</span>
              </h3>
              <span className="text-[10px] text-[#ccff00] font-mono font-bold">
                {selectedKbIds.length} Attached
              </span>
            </div>

            <p className="text-xs text-zinc-400">
              Select which of your uploaded document libraries this agent retrieves context from:
            </p>

            <div className="space-y-2 font-mono">
              {knowledgeBases.map((kb) => (
                <label
                  key={kb.id}
                  className={cn(
                    "flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all",
                    selectedKbIds.includes(kb.id)
                      ? "border-[#ccff00]/50 bg-[#ccff00]/10 shadow-xs"
                      : "border-white/10 bg-[#050608] hover:bg-[#12141c]"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={selectedKbIds.includes(kb.id)}
                    onChange={() => handleToggleKb(kb.id)}
                    className="accent-[#ccff00] w-4 h-4 rounded"
                  />
                  <div className="flex-1">
                    <span className="text-xs font-bold text-white block">{kb.name}</span>
                    <span className="text-[11px] text-zinc-400 block">
                      {kb.documentCount} documents · {kb.totalChunks} vector chunks · {kb.chunkingStrategy}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Live Interactive Preview */}
        <div className="lg:col-span-5 h-[700px] sticky top-24">
          <ChatbotPreview
            chatbot={activeBot}
            activeTenant={activeTenant}
          />
        </div>
      </div>
    </div>
  );
}
