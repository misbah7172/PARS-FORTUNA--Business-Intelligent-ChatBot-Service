import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient, Chatbot, KnowledgeBase, ChatbotConfig } from "@/types";
import { saveChatbotConfig, updateChatbot } from "@/lib/api";
import { ChatbotPreview } from "./ChatbotPreview";
import {
  Bot,
  Sparkles,
  Sliders,
  Database,
  Cpu,
  Save,
  Check,
  Loader2,
  RefreshCw,
  Layers,
  HelpCircle,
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
  const [avatar, setAvatar] = useState(activeBot?.avatar || "⚡");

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
      support: `You are the official customer support representative for ${activeTenant.name}. Be polite, empathetic, and answer questions thoroughly based strictly on the company documentation. If unsure, offer to connect with human support.`,
      concise: `You are a concise business assistant for ${activeTenant.name}. Provide direct, brief, bullet-pointed answers grounded strictly on the attached knowledge base. Avoid conversational fluff.`,
      technical: `You are a technical solutions architect for ${activeTenant.name}. Provide precise, in-depth architectural and code solutions with exact citations from the uploaded technical manuals.`,
      sales: `You are an expert product specialist for ${activeTenant.name}. Highlight product value, pricing advantages, and guide customers toward solutions based on our official service offerings.`,
    };
    setSystemPrompt(presets[tone]);
  };

  if (!activeBot) {
    return (
      <div className="p-12 text-center text-slate-400">
        <Loader2 size={24} className="animate-spin mx-auto mb-2 text-emerald-400" />
        <span>Loading assigned chatbot configuration...</span>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl lg:text-2xl font-extrabold text-white">
              Chatbot Agent Studio
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
              CONFIG v{activeBot.configVersion}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Configure how your business AI agent represents your brand, select grounded document collections, and test in real time.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className={cn(
            "flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-md cursor-pointer disabled:opacity-50",
            savedSuccess
              ? "bg-emerald-600 text-white shadow-emerald-500/30"
              : "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
          )}
        >
          {saving ? (
            <Loader2 size={15} className="animate-spin" />
          ) : savedSuccess ? (
            <Check size={15} />
          ) : (
            <Save size={15} />
          )}
          <span>{savedSuccess ? "Saved & Live!" : saving ? "Publishing..." : "Save & Publish"}</span>
        </button>
      </div>

      {/* Main Grid: Left Editor + Right Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Form Editor */}
        <div className="lg:col-span-7 space-y-6">
          {/* Identity & Persona Card */}
          <div className="p-6 rounded-3xl border border-border/80 bg-slate-900/80 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Bot size={16} className="text-emerald-400" />
              <span>Identity & Avatar</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Agent Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-border/80 text-white outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Avatar Emoji</label>
                <div className="flex gap-1.5">
                  {["⚡", "🤖", "💼", "🧠", "🎯", "🛡️", "🚀"].map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setAvatar(em)}
                      className={cn(
                        "w-8 h-8 rounded-xl border flex items-center justify-center text-sm transition-all cursor-pointer",
                        avatar === em
                          ? "border-emerald-500 bg-emerald-500/20 shadow-xs"
                          : "border-border bg-slate-950 hover:bg-slate-800"
                      )}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* System Instructions / Prompt Card */}
          <div className="p-6 rounded-3xl border border-border/80 bg-slate-900/80 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles size={16} className="text-emerald-400" />
                <span>System Instructions & Behavior</span>
              </h3>
            </div>

            {/* Persona Preset Buttons */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-400 font-medium">Quick Persona Presets:</span>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "support", label: "Customer Support" },
                  { id: "concise", label: "Concise & Direct" },
                  { id: "technical", label: "Technical Specialist" },
                  { id: "sales", label: "Product & Sales" },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyTonePreset(p.id as any)}
                    className="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-slate-950 hover:bg-slate-800 border border-border/80 text-slate-300 hover:text-emerald-400 transition-colors cursor-pointer"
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
              className="w-full p-4 text-xs font-mono rounded-2xl bg-slate-950 border border-border/80 text-slate-200 outline-none focus:border-emerald-500 leading-relaxed resize-none"
            />
          </div>

          {/* LLM Model & Hyperparameters Card */}
          <div className="p-6 rounded-3xl border border-border/80 bg-slate-900/80 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders size={16} className="text-emerald-400" />
              <span>Model & Hyperparameters</span>
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">LLM Engine</label>
                <select
                  value={llmModel}
                  onChange={(e) => setLlmModel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-border/80 text-white outline-none focus:border-emerald-500 font-medium"
                >
                  <option value="gpt-4o-mini">OpenAI GPT-4o Mini (Fast & Cost Efficient)</option>
                  <option value="gpt-4o">OpenAI GPT-4o (Highest Intelligence)</option>
                  <option value="claude-3-5-sonnet-20241022">Anthropic Claude 3.5 Sonnet</option>
                  <option value="gemini-1.5-pro">Google Gemini 1.5 Pro</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between font-semibold text-slate-300 mb-1.5">
                  <span>Temperature (Creativity): <span className="font-mono text-emerald-400">{temperature}</span></span>
                  <span className="text-[10px] text-slate-500">0.0 (Strict) ➔ 1.0 (Creative)</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div>
                <div className="flex justify-between font-semibold text-slate-300 mb-1.5">
                  <span>Top-K Context Chunks: <span className="font-mono text-emerald-400">{topK}</span></span>
                  <span className="text-[10px] text-slate-500">Number of document excerpts retrieved</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={20}
                  step={1}
                  value={topK}
                  onChange={(e) => setTopK(parseInt(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Grounding Knowledge Bases Selection */}
          <div className="p-6 rounded-3xl border border-border/80 bg-slate-900/80 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Database size={16} className="text-emerald-400" />
                <span>Grounded Knowledge Base Collections</span>
              </h3>
              <span className="text-[10px] text-emerald-400 font-mono">
                {selectedKbIds.length} Attached
              </span>
            </div>

            <p className="text-xs text-slate-400">
              Select which of your uploaded document libraries this agent can retrieve context from:
            </p>

            <div className="space-y-2">
              {knowledgeBases.map((kb) => (
                <label
                  key={kb.id}
                  className={cn(
                    "flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all",
                    selectedKbIds.includes(kb.id)
                      ? "border-emerald-500/50 bg-emerald-500/10 shadow-xs"
                      : "border-border/80 bg-slate-950 hover:bg-slate-800"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={selectedKbIds.includes(kb.id)}
                    onChange={() => handleToggleKb(kb.id)}
                    className="accent-emerald-500 w-4 h-4 rounded"
                  />
                  <div className="flex-1">
                    <span className="text-xs font-bold text-white block">{kb.name}</span>
                    <span className="text-[11px] text-slate-400 block">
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
