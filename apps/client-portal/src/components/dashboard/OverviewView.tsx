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
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fade-in font-sans">
      {/* Welcome Banner */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-6 rounded-2xl border border-[#1e212b] bg-[#0b0d12] relative overflow-hidden shadow-xl">
        <div className="space-y-1.5 z-10">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#00e5ff] font-mono">
            <ShieldCheck size={14} />
            <span>DEDICATED TENANT PARTITION</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            {activeTenant.name}
          </h1>
          <p className="text-xs text-[#8a8d9b] max-w-xl leading-relaxed">
            Enterprise conversational intelligence workspace. Upload domain documents to your isolated knowledge base and configure your dedicated AI chatbot endpoint.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 z-10 font-mono">
          <button
            onClick={() => onNavigate("chatbot")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00e5ff] hover:bg-[#33ebff] text-[#08090c] font-bold text-xs transition-all shadow-[0_0_15px_rgba(0,229,255,0.2)] cursor-pointer"
          >
            <Bot size={15} />
            <span>Agent Studio</span>
          </button>
          <button
            onClick={() => onNavigate("credentials")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0e1015] hover:bg-[#161820] border border-[#1e212b] text-white font-semibold text-xs transition-all cursor-pointer"
          >
            <KeyRound size={14} />
            <span>API Credentials</span>
          </button>
        </div>
      </div>

      {/* Real Dynamic Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        {/* Metric 1: Monthly Cost */}
        <div className="p-5 rounded-xl border border-[#1e212b] bg-[#0b0d12] space-y-3">
          <div className="flex items-center justify-between text-[#8a8d9b]">
            <span className="text-xs font-semibold uppercase">Monthly Spend</span>
            <div className="w-8 h-8 rounded-lg bg-[#00e5ff]/10 text-[#00e5ff] flex items-center justify-center">
              <CreditCard size={15} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white">
              ${totalBill.toFixed(2)}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#00e5ff] mt-0.5 font-medium">
              <span className="capitalize">{activeTenant.subscriptionTier} Plan</span>
              <span className="text-zinc-600">· 30-day cycle</span>
            </div>
          </div>
        </div>

        {/* Metric 2: Queries Volume */}
        <div className="p-5 rounded-xl border border-[#1e212b] bg-[#0b0d12] space-y-3">
          <div className="flex items-center justify-between text-[#8a8d9b]">
            <span className="text-xs font-semibold uppercase">Query Quota</span>
            <div className="w-8 h-8 rounded-lg bg-[#00e5ff]/10 text-[#00e5ff] flex items-center justify-center">
              <Activity size={15} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white">
              {queryCount.toLocaleString()}
              <span className="text-xs font-normal text-[#8a8d9b]"> / {queryLimit.toLocaleString()}</span>
            </div>
            <div className="w-full bg-[#161820] rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-[#00e5ff] h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, (queryCount / (queryLimit || 1)) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Metric 3: Token Consumption */}
        <div className="p-5 rounded-xl border border-[#1e212b] bg-[#0b0d12] space-y-3">
          <div className="flex items-center justify-between text-[#8a8d9b]">
            <span className="text-xs font-semibold uppercase">Tokens Used</span>
            <div className="w-8 h-8 rounded-lg bg-[#00e5ff]/10 text-[#00e5ff] flex items-center justify-center">
              <Zap size={15} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white">
              {tokenCount > 1000 ? `${(tokenCount / 1000).toFixed(1)}k` : tokenCount}
              <span className="text-xs font-normal text-[#8a8d9b]"> / {(tokenLimit / 1_000_000).toFixed(0)}M</span>
            </div>
            <div className="w-full bg-[#161820] rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-[#00e5ff] h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, (tokenCount / (tokenLimit || 1)) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Metric 4: Knowledge Base Grounding */}
        <div className="p-5 rounded-xl border border-[#1e212b] bg-[#0b0d12] space-y-3">
          <div className="flex items-center justify-between text-[#8a8d9b]">
            <span className="text-xs font-semibold uppercase">Grounded Vectors</span>
            <div className="w-8 h-8 rounded-lg bg-[#00e5ff]/10 text-[#00e5ff] flex items-center justify-center">
              <HardDrive size={15} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white">
              {totalChunks.toLocaleString()}
              <span className="text-xs font-normal text-[#8a8d9b]"> chunks</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#8a8d9b] mt-0.5">
              <span>{totalDocuments} documents</span>
              <span>· {storageMb.toFixed(2)} MB stored</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Active Chatbot Agent Showcase */}
        <div className="lg:col-span-2 p-6 rounded-2xl border border-[#1e212b] bg-[#0b0d12] space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#00e5ff]/10 border border-[#00e5ff]/30 text-[#00e5ff] flex items-center justify-center font-bold">
                <Bot size={18} />
              </div>
              <div>
                <h3 className="text-base font-bold text-white font-mono">
                  {assignedBot?.name || `${activeTenant.name} Assistant`}
                </h3>
                <p className="text-xs text-[#8a8d9b]">Primary Assigned Business Agent</p>
              </div>
            </div>

            <span className="text-[10px] font-mono px-2.5 py-1 rounded bg-[#00e5ff]/10 text-[#00e5ff] border border-[#00e5ff]/30 font-semibold uppercase">
              ACTIVE INSTANCE
            </span>
          </div>

          {/* Agent Spec Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
            <div className="p-3 rounded-lg bg-[#0e1015] border border-[#1e212b] text-xs">
              <span className="text-[10px] text-[#8a8d9b] block mb-0.5">LLM Engine</span>
              <span className="font-bold text-white">{assignedBot?.config?.llmModel || "gpt-4o-mini"}</span>
            </div>
            <div className="p-3 rounded-lg bg-[#0e1015] border border-[#1e212b] text-xs">
              <span className="text-[10px] text-[#8a8d9b] block mb-0.5">Retrieval</span>
              <span className="font-bold text-white uppercase">{assignedBot?.config?.retrievalStrategy || "hybrid"}</span>
            </div>
            <div className="p-3 rounded-lg bg-[#0e1015] border border-[#1e212b] text-xs">
              <span className="text-[10px] text-[#8a8d9b] block mb-0.5">Top-K Context</span>
              <span className="font-bold text-white">{assignedBot?.config?.topK ?? 10} chunks</span>
            </div>
            <div className="p-3 rounded-lg bg-[#0e1015] border border-[#1e212b] text-xs">
              <span className="text-[10px] text-[#8a8d9b] block mb-0.5">L1/L2 Cache</span>
              <span className="font-bold text-[#00e5ff]">ENABLED</span>
            </div>
          </div>

          {/* System Instructions Preview */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-zinc-300 font-mono">System Instruction Prompt</span>
            <div className="p-4 rounded-xl bg-[#0e1015] border border-[#1e212b] text-xs font-mono text-zinc-300 leading-relaxed max-h-28 overflow-y-auto">
              {assignedBot?.config?.systemPrompt || `You are the official customer service assistant for ${activeTenant.name}...`}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-[#1e212b] font-mono">
            <button
              onClick={() => onNavigate("chatbot")}
              className="text-xs font-semibold text-[#00e5ff] hover:text-[#33ebff] flex items-center gap-1 cursor-pointer"
            >
              <span>Tune Parameters &amp; Grounding</span>
              <ChevronRight size={13} />
            </button>
            <span className="text-[10px] text-[#8a8d9b]">
              Updated: {assignedBot?.updatedAt ? new Date(assignedBot.updatedAt).toLocaleDateString() : "Just now"}
            </span>
          </div>
        </div>

        {/* Right 1 Col: Credentials & Fast Integration */}
        <div className="p-6 rounded-2xl border border-[#1e212b] bg-[#0b0d12] space-y-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                <KeyRound size={15} className="text-[#00e5ff]" />
                <span>API Credentials</span>
              </h3>
              <span className="text-[10px] font-mono text-[#10b981]">PROD KEY</span>
            </div>

            <p className="text-xs text-[#8a8d9b] leading-relaxed">
              Use your tenant authorization key to embed this chatbot agent directly into your web applications or mobile apps.
            </p>

            <div className="space-y-2 font-mono">
              <label className="text-[10px] uppercase text-[#8a8d9b] font-bold">Client API Key</label>
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[#0e1015] border border-[#1e212b]">
                <code className="text-xs text-[#00e5ff] flex-1 truncate">
                  {activeTenant.apiKey || "pf_live_secret_key"}
                </code>
                <button
                  onClick={() => copyToClipboard(activeTenant.apiKey, "apiKey")}
                  className="p-1.5 rounded hover:bg-[#161820] text-[#8a8d9b] hover:text-white transition-colors cursor-pointer"
                  title="Copy API key"
                >
                  {copiedKey === "apiKey" ? <Check size={13} className="text-[#10b981]" /> : <Copy size={13} />}
                </button>
              </div>
            </div>

            <div className="space-y-2 font-mono">
              <label className="text-[10px] uppercase text-[#8a8d9b] font-bold">API Gateway Endpoint</label>
              <div className="p-2.5 rounded-lg bg-[#0e1015] border border-[#1e212b] text-xs text-zinc-300 truncate">
                http://127.0.0.1:8000/api/v1/chat
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigate("credentials")}
            className="w-full py-2.5 rounded-xl bg-[#0e1015] hover:bg-[#161820] border border-[#1e212b] text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer font-mono"
          >
            <span>View Full Integration Guide</span>
            <ArrowUpRight size={13} className="text-[#00e5ff]" />
          </button>
        </div>
      </div>
    </div>
  );
}
