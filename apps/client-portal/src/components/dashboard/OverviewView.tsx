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
  Cpu,
  Layers,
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

  const queryCount = usage?.queries_this_month ?? 0;
  const queryLimit = usage?.query_limit ?? 50000;
  const tokenCount = usage?.tokens_used ?? 0;
  const tokenLimit = usage?.token_limit ?? 10000000;
  const storageMb = usage?.vector_storage_mb ?? 0.0;
  const totalBill = usage?.estimated_total_bill ?? activeTenant.monthlySpend;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-6 rounded-2xl border border-[#27272a] bg-[#121215] relative overflow-hidden shadow-xl">
        <div className="space-y-1.5 z-10">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-400">
            <ShieldCheck size={14} />
            <span>Dedicated Tenant Partition</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            {activeTenant.name}
          </h1>
          <p className="text-xs text-zinc-400 max-w-xl leading-relaxed">
            Enterprise conversational intelligence workspace. Upload domain documents to your isolated knowledge base and configure your dedicated AI chatbot endpoint.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 z-10">
          <button
            onClick={() => onNavigate("chatbot")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-all shadow-md cursor-pointer"
          >
            <Bot size={15} />
            <span>Agent Studio</span>
          </button>
          <button
            onClick={() => onNavigate("credentials")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-semibold text-xs transition-all cursor-pointer"
          >
            <KeyRound size={14} />
            <span>API Credentials</span>
          </button>
        </div>
      </div>

      {/* Real Dynamic Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Monthly Cost */}
        <div className="p-5 rounded-xl border border-[#27272a] bg-[#121215] space-y-3">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-semibold">Estimated Monthly Spend</span>
            <div className="w-8 h-8 rounded-lg bg-blue-600/10 text-blue-400 flex items-center justify-center">
              <CreditCard size={15} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white">
              ${totalBill.toFixed(2)}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-blue-400 mt-0.5 font-medium">
              <span className="capitalize">{activeTenant.subscriptionTier} Plan</span>
              <span className="text-zinc-500">· 30-day billing cycle</span>
            </div>
          </div>
        </div>

        {/* Metric 2: Queries Volume */}
        <div className="p-5 rounded-xl border border-[#27272a] bg-[#121215] space-y-3">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-semibold">Queries this Month</span>
            <div className="w-8 h-8 rounded-lg bg-blue-600/10 text-blue-400 flex items-center justify-center">
              <Activity size={15} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white">
              {queryCount.toLocaleString()}
              <span className="text-xs font-normal text-zinc-400"> / {queryLimit.toLocaleString()}</span>
            </div>
            <div className="w-full bg-zinc-800 rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-blue-500 h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, (queryCount / (queryLimit || 1)) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Metric 3: Token Consumption */}
        <div className="p-5 rounded-xl border border-[#27272a] bg-[#121215] space-y-3">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-semibold">LLM Tokens Consumed</span>
            <div className="w-8 h-8 rounded-lg bg-blue-600/10 text-blue-400 flex items-center justify-center">
              <Zap size={15} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white">
              {tokenCount > 1000 ? `${(tokenCount / 1000).toFixed(1)}k` : tokenCount}
              <span className="text-xs font-normal text-zinc-400"> / {(tokenLimit / 1_000_000).toFixed(0)}M</span>
            </div>
            <div className="w-full bg-zinc-800 rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-blue-400 h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, (tokenCount / (tokenLimit || 1)) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Metric 4: Knowledge Base Grounding */}
        <div className="p-5 rounded-xl border border-[#27272a] bg-[#121215] space-y-3">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-semibold">Grounded Vectors</span>
            <div className="w-8 h-8 rounded-lg bg-blue-600/10 text-blue-400 flex items-center justify-center">
              <HardDrive size={15} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white">
              {totalChunks.toLocaleString()}
              <span className="text-xs font-normal text-zinc-400"> chunks</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 mt-0.5">
              <span>{totalDocuments} documents</span>
              <span>· {storageMb.toFixed(2)} MB stored</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Active Chatbot Agent Showcase */}
        <div className="lg:col-span-2 p-6 rounded-2xl border border-[#27272a] bg-[#121215] space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
                <Bot size={18} />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  {assignedBot?.name || `${activeTenant.name} Assistant`}
                </h3>
                <p className="text-xs text-zinc-400">Primary Assigned Business Agent</p>
              </div>
            </div>

            <span className="text-[10px] font-mono px-2.5 py-1 rounded bg-blue-600/10 text-blue-400 border border-blue-500/30 font-semibold uppercase">
              ACTIVE INSTANCE
            </span>
          </div>

          {/* Agent Spec Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-[#09090b] border border-[#27272a] text-xs">
              <span className="text-[10px] text-zinc-400 block mb-0.5">LLM Engine</span>
              <span className="font-mono font-bold text-white">{assignedBot?.config?.llmModel || "gpt-4o-mini"}</span>
            </div>
            <div className="p-3 rounded-lg bg-[#09090b] border border-[#27272a] text-xs">
              <span className="text-[10px] text-zinc-400 block mb-0.5">Retrieval</span>
              <span className="font-mono font-bold text-white uppercase">{assignedBot?.config?.retrievalStrategy || "hybrid"}</span>
            </div>
            <div className="p-3 rounded-lg bg-[#09090b] border border-[#27272a] text-xs">
              <span className="text-[10px] text-zinc-400 block mb-0.5">Top-K Context</span>
              <span className="font-mono font-bold text-white">{assignedBot?.config?.topK ?? 10} chunks</span>
            </div>
            <div className="p-3 rounded-lg bg-[#09090b] border border-[#27272a] text-xs">
              <span className="text-[10px] text-zinc-400 block mb-0.5">L1/L2 Cache</span>
              <span className="font-mono font-bold text-blue-400">ENABLED</span>
            </div>
          </div>

          {/* System Instructions Preview */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-zinc-300">System Instruction Prompt</span>
            <div className="p-4 rounded-xl bg-[#09090b] border border-[#27272a] text-xs font-mono text-zinc-300 leading-relaxed max-h-28 overflow-y-auto">
              {assignedBot?.config?.systemPrompt || `You are the official customer service assistant for ${activeTenant.name}...`}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-[#27272a]">
            <button
              onClick={() => onNavigate("chatbot")}
              className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer"
            >
              <span>Configure System Parameters</span>
              <ChevronRight size={14} />
            </button>

            <button
              onClick={() => onNavigate("chatbot")}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-all cursor-pointer shadow-xs"
            >
              Test in Playground
            </button>
          </div>
        </div>

        {/* Right 1 Col: Quick Integration Kit */}
        <div className="p-6 rounded-2xl border border-[#27272a] bg-[#121215] flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2 text-white font-bold text-sm mb-1">
              <KeyRound size={16} className="text-blue-400" />
              <span>Developer Integration</span>
            </div>
            <p className="text-xs text-zinc-400">
              Credentials and endpoints for embedding into your React, Next.js, or backend application.
            </p>
          </div>

          {/* API Key Box */}
          <div className="p-3.5 rounded-xl bg-[#09090b] border border-[#27272a] space-y-1.5">
            <div className="flex justify-between text-[10px] text-zinc-400 font-semibold">
              <span>Bearer Authorization Key</span>
              <span className="text-blue-400 font-mono">pf_live_...</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={activeTenant.apiKey}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#121215] border border-zinc-800 font-mono text-[10px] text-zinc-300 select-all outline-none"
              />
              <button
                onClick={() => copyToClipboard(activeTenant.apiKey, "key")}
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white transition-colors cursor-pointer"
                title="Copy API Key"
              >
                {copiedKey === "key" ? <Check size={13} className="text-blue-400" /> : <Copy size={13} />}
              </button>
            </div>
          </div>

          {/* Chatbot ID Box */}
          <div className="p-3.5 rounded-xl bg-[#09090b] border border-[#27272a] space-y-1.5">
            <div className="flex justify-between text-[10px] text-zinc-400 font-semibold">
              <span>Assigned Chatbot ID</span>
              <span className="text-zinc-500 font-mono">UUID</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={assignedBot?.id || ""}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#121215] border border-zinc-800 font-mono text-[10px] text-zinc-300 select-all outline-none"
              />
              <button
                onClick={() => copyToClipboard(assignedBot?.id || "", "botId")}
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white transition-colors cursor-pointer"
                title="Copy Chatbot ID"
              >
                {copiedKey === "botId" ? <Check size={13} className="text-blue-400" /> : <Copy size={13} />}
              </button>
            </div>
          </div>

          <button
            onClick={() => onNavigate("credentials")}
            className="w-full py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-white transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>View SDK Snippets (JS, React, Python)</span>
            <ArrowUpRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
