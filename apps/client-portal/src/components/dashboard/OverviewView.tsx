import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient, Chatbot, KnowledgeBase, ClientUsage } from "@/types";
import { getTenantUsage } from "@/lib/api";
import {
  Bot,
  Database,
  KeyRound,
  CreditCard,
  Zap,
  TrendingUp,
  Activity,
  Copy,
  Check,
  ArrowUpRight,
  HardDrive,
  FileText,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  Loader2,
} from "lucide-react";

export function OverviewView({
  activeTenant,
  chatbots,
  knowledgeBases,
  onNavigate,
}: {
  activeTenant: BusinessClient;
  chatbots: Chatbot[];
  knowledgeBases: KnowledgeBase[];
  onNavigate: (tab: any) => void;
}) {
  const [usage, setUsage] = useState<ClientUsage | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUsage() {
      try {
        setLoading(true);
        const data = await getTenantUsage(activeTenant.id);
        setUsage(data);
      } catch (err) {
        console.error("Failed to load usage:", err);
      } finally {
        setLoading(false);
      }
    }
    loadUsage();
  }, [activeTenant.id]);

  const assignedBot = chatbots[0];
  const primaryKB = knowledgeBases[0];

  const copyToClipboard = (text: string, keyName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(keyName);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const totalDocuments = knowledgeBases.reduce((acc, kb) => acc + (kb.documentCount || 0), 0);
  const totalChunks = knowledgeBases.reduce((acc, kb) => acc + (kb.totalChunks || 0), 0);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-6 rounded-3xl border border-emerald-500/20 bg-gradient-to-r from-slate-900/90 via-slate-900/60 to-emerald-950/20 backdrop-blur-xl relative overflow-hidden shadow-xl">
        <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-1.5 z-10">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <Sparkles size={14} />
            <span>Dedicated Business Cloud Instance</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
            {activeTenant.name}
          </h1>
          <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
            Your private conversational intelligence workspace. Upload domain documents to your isolated knowledge base and configure your dedicated AI chatbot endpoint.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 z-10">
          <button
            onClick={() => onNavigate("chatbot")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition-all shadow-md cursor-pointer"
          >
            <Bot size={15} />
            <span>Open Agent Studio</span>
          </button>
          <button
            onClick={() => onNavigate("credentials")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-white font-semibold text-xs transition-all cursor-pointer"
          >
            <KeyRound size={14} />
            <span>Get API Keys</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Monthly Cost */}
        <div className="p-5 rounded-2xl border border-border/80 bg-slate-900/70 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Estimated Monthly Bill</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <CreditCard size={15} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white">
              ${usage ? usage.estimated_total_bill.toFixed(2) : "99.00"}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 mt-0.5">
              <span className="font-semibold capitalize">{activeTenant.subscriptionTier} Plan</span>
              <span className="text-slate-500">· Next bill in 30 days</span>
            </div>
          </div>
        </div>

        {/* Metric 2: Queries Volume */}
        <div className="p-5 rounded-2xl border border-border/80 bg-slate-900/70 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Queries this Month</span>
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
              <Activity size={15} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white">
              {usage ? usage.queries_this_month.toLocaleString() : "1,420"}
              <span className="text-xs font-normal text-slate-400"> / {usage?.query_limit.toLocaleString() || "50,000"}</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-cyan-400 h-full rounded-full"
                style={{ width: `${Math.min(100, ((usage?.queries_this_month || 1420) / (usage?.query_limit || 50000)) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Metric 3: Token Consumption */}
        <div className="p-5 rounded-2xl border border-border/80 bg-slate-900/70 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">LLM Tokens Consumed</span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <Zap size={15} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white">
              {usage ? (usage.tokens_used / 1000).toFixed(1) + "k" : "348.2k"}
              <span className="text-xs font-normal text-slate-400"> / {(usage?.token_limit ? usage.token_limit / 1_000_000 : 10)}M</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-purple-400 h-full rounded-full"
                style={{ width: `${Math.min(100, ((usage?.tokens_used || 348200) / (usage?.token_limit || 10000000)) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Metric 4: Knowledge Base Grounding */}
        <div className="p-5 rounded-2xl border border-border/80 bg-slate-900/70 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Grounded Vectors</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <HardDrive size={15} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white">
              {totalChunks.toLocaleString()}
              <span className="text-xs font-normal text-slate-400"> chunks</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
              <span>{totalDocuments} documents</span>
              <span>· {usage?.vector_storage_mb || "42.5"} MB stored</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Active Chatbot Agent Showcase */}
        <div className="lg:col-span-2 p-6 rounded-3xl border border-border/80 bg-slate-900/80 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center text-lg">
                {assignedBot?.avatar || "⚡"}
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  {assignedBot?.name || `${activeTenant.name} AI Assistant`}
                </h3>
                <p className="text-xs text-slate-400">Primary Assigned Business Agent</p>
              </div>
            </div>

            <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-semibold">
              LIVE & ACTIVE
            </span>
          </div>

          {/* Agent Spec Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-border/60 text-xs">
              <span className="text-[10px] text-slate-400 block mb-0.5">LLM Engine</span>
              <span className="font-mono font-bold text-white">{assignedBot?.config.llmModel || "gpt-4o-mini"}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-border/60 text-xs">
              <span className="text-[10px] text-slate-400 block mb-0.5">Retrieval</span>
              <span className="font-mono font-bold text-white uppercase">{assignedBot?.config.retrievalStrategy || "hybrid"}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-border/60 text-xs">
              <span className="text-[10px] text-slate-400 block mb-0.5">Top-K Context</span>
              <span className="font-mono font-bold text-white">{assignedBot?.config.topK || 10} chunks</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-border/60 text-xs">
              <span className="text-[10px] text-slate-400 block mb-0.5">L1/L2 Caching</span>
              <span className="font-mono font-bold text-emerald-400">ENABLED</span>
            </div>
          </div>

          {/* System Instructions Preview */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-300">System Instruction Prompt</span>
            <div className="p-4 rounded-xl bg-slate-950 border border-border/80 text-xs font-mono text-slate-300 leading-relaxed max-h-28 overflow-y-auto">
              {assignedBot?.config.systemPrompt || "You are the official customer service assistant for this business..."}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-border/60">
            <button
              onClick={() => onNavigate("chatbot")}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
            >
              <span>Customize Agent Instructions & Hyperparameters</span>
              <ChevronRight size={14} />
            </button>

            <button
              onClick={() => onNavigate("chatbot")}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition-all cursor-pointer shadow-xs"
            >
              Test in Playground
            </button>
          </div>
        </div>

        {/* Right 1 Col: Quick Integration Kit */}
        <div className="p-6 rounded-3xl border border-border/80 bg-slate-900/80 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2 text-white font-bold text-sm mb-1">
              <KeyRound size={16} className="text-emerald-400" />
              <span>Quick Integration</span>
            </div>
            <p className="text-xs text-slate-400">
              Use your live credentials to embed this chatbot into your React, Next.js, or mobile app.
            </p>
          </div>

          {/* API Key Box */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-border/80 space-y-1.5">
            <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
              <span>Client Bearer Key</span>
              <span className="text-emerald-400 font-mono">pf_live_...</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={activeTenant.apiKey}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[10px] text-slate-300 select-all outline-none"
              />
              <button
                onClick={() => copyToClipboard(activeTenant.apiKey, "key")}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors cursor-pointer"
                title="Copy API Key"
              >
                {copiedKey === "key" ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
              </button>
            </div>
          </div>

          {/* Chatbot ID Box */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-border/80 space-y-1.5">
            <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
              <span>Assigned Chatbot ID</span>
              <span className="text-slate-500 font-mono">UUID</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={assignedBot?.id || ""}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[10px] text-slate-300 select-all outline-none"
              />
              <button
                onClick={() => copyToClipboard(assignedBot?.id || "", "botId")}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors cursor-pointer"
                title="Copy Chatbot ID"
              >
                {copiedKey === "botId" ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
              </button>
            </div>
          </div>

          <button
            onClick={() => onNavigate("credentials")}
            className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>View Full Code Snippets (cURL, JS, Python)</span>
            <ArrowUpRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
