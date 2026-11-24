import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient, ClientUsage } from "@/types";
import { getTenantUsage, updateSubscription } from "@/lib/api";
import {
  CreditCard,
  Zap,
  Check,
  ShieldCheck,
  TrendingUp,
  Loader2,
  CheckCircle2,
  Cpu,
  Gift,
} from "lucide-react";

export function BillingView({
  activeTenant,
  onRefreshTenant,
}: {
  activeTenant: BusinessClient;
  onRefreshTenant: () => Promise<void>;
}) {
  const [usage, setUsage] = useState<ClientUsage | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingTier, setUpdatingTier] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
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
    loadData();
  }, [activeTenant.id]);

  const handleSelectPlan = async (tier: "free" | "starter" | "pro" | "enterprise") => {
    if (tier === activeTenant.subscriptionTier) return;
    setUpdatingTier(tier);
    try {
      await updateSubscription(activeTenant.id, tier);
      setSuccessMsg(`Successfully updated subscription to ${tier.toUpperCase()} plan.`);
      setTimeout(() => setSuccessMsg(null), 3000);
      await onRefreshTenant();
      const updatedUsage = await getTenantUsage(activeTenant.id);
      setUsage(updatedUsage);
    } catch (err) {
      console.error("Failed to update subscription:", err);
    } finally {
      setUpdatingTier(null);
    }
  };

  const plans = [
    {
      id: "free",
      name: "Free Exploration",
      price: 0,
      period: "month",
      desc: "Free exploration tier with default assigned chatbot agent.",
      features: [
        "100 queries / month",
        "50,000 LLM tokens included",
        "Default assigned business agent",
        "Answers strictly from your attached data",
        "Standard vector retrieval",
      ],
    },
    {
      id: "starter",
      name: "Starter Tier",
      price: 29,
      period: "month",
      desc: "For small business websites and pilot projects.",
      features: [
        "Up to 5,000 queries / month",
        "1,000,000 tokens included",
        "1 Knowledge Base (100MB vectors)",
        "Standard dense vector search",
        "Community & ticket support",
      ],
    },
    {
      id: "pro",
      name: "Pro Intelligence",
      price: 99,
      period: "month",
      recommended: true,
      desc: "For growing platforms, high-traffic SaaS & e-commerce.",
      features: [
        "Up to 50,000 queries / month",
        "10,000,000 tokens included",
        "Unlimited Knowledge Base uploads",
        "Dense Qdrant + BM25 Hybrid RAG",
        "L1/L2 Multi-tier vector cache (<15ms)",
        "Priority Direct Live Support",
      ],
    },
    {
      id: "enterprise",
      name: "Enterprise Dedicated",
      price: 299,
      period: "month",
      desc: "For high-scale corporate architectures & CRM bots.",
      features: [
        "Up to 500,000 queries / month",
        "100,000,000 tokens included",
        "Custom fine-tuned system personas",
        "Cross-Encoder reranking models",
        "Dedicated rate-limit queues",
        "24/7 Dedicated AI Engineer hotline",
      ],
    },
  ];

  const queryCount = usage?.queries_this_month ?? 0;
  const queryLimit = usage?.query_limit ?? 50000;
  const tokenCount = usage?.tokens_used ?? 0;
  const tokenLimit = usage?.token_limit ?? 10000000;
  const storageMb = usage?.vector_storage_mb ?? 0.0;
  const totalBill = usage?.estimated_total_bill ?? activeTenant.monthlySpend;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fade-in font-sans">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl lg:text-2xl font-extrabold text-white">
            Cost, Usage &amp; Subscription Plans
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#12141c] text-[#ccff00] border border-white/10 font-semibold uppercase">
            SUBSCRIPTION SERVICE
          </span>
        </div>
        <p className="text-xs text-zinc-400 mt-1">
          Manage your cloud subscription tier, inspect live token volume, and scale your chatbot's compute capacity.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2 font-mono">
          <CheckCircle2 size={16} className="text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 4-Tier Subscription Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((plan) => {
          const isCurrent = activeTenant.subscriptionTier === plan.id;
          const isUpdating = updatingTier === plan.id;
          return (
            <div
              key={plan.id}
              className={cn(
                "p-5 rounded-2xl border flex flex-col justify-between space-y-5 transition-all relative overflow-hidden",
                plan.recommended
                  ? "border-[#ccff00] bg-[#090a0f] shadow-xl shadow-[#ccff00]/10"
                  : "border-white/10 bg-[#090a0f]"
              )}
            >
              {plan.recommended && (
                <div className="absolute top-3.5 right-3.5">
                  <span className="px-2 py-0.5 rounded text-[8px] font-bold bg-[#ccff00] text-[#050608] uppercase font-mono">
                    RECOMMENDED
                  </span>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <h3 className="text-base font-bold text-white font-mono">{plan.name}</h3>
                  <p className="text-[11px] text-zinc-400 mt-0.5 min-h-[30px]">{plan.desc}</p>
                </div>

                <div className="flex items-baseline gap-1 font-mono">
                  <span className="text-2xl font-extrabold text-white">${plan.price}</span>
                  <span className="text-[11px] text-zinc-500">/{plan.period}</span>
                </div>

                <div className="pt-3 border-t border-white/10 space-y-2 text-[11px] text-zinc-300 font-mono">
                  {plan.features.map((f, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Check size={13} className="text-[#ccff00] shrink-0 mt-0.5" />
                      <span className="leading-tight">{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => handleSelectPlan(plan.id as any)}
                disabled={isCurrent || isUpdating}
                className={cn(
                  "w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2 font-mono",
                  isCurrent
                    ? "bg-[#050608] text-[#ccff00] border border-[#ccff00]/30 cursor-default"
                    : plan.recommended
                    ? "bg-[#ccff00] hover:bg-[#d9ff33] text-[#050608] shadow-[0_0_15px_rgba(204,255,0,0.25)]"
                    : "bg-[#050608] hover:bg-[#12141c] border border-white/10 text-white"
                )}
              >
                {isUpdating && <Loader2 size={13} className="animate-spin" />}
                <span>{isCurrent ? "Current Plan" : `Switch to ${plan.name}`}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Live Resource Usage Tracker */}
      <div className="p-6 rounded-2xl border border-white/10 bg-[#090a0f] space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2 font-mono">
            <TrendingUp size={18} className="text-[#ccff00]" />
            <span>Real-time Compute &amp; Storage Metering (Live Calculations)</span>
          </h3>
          <span className="text-xs font-mono text-zinc-400">
            Total Monthly Spend: <strong className="text-white">${totalBill.toFixed(2)}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-mono">
          {/* Queries */}
          <div className="p-4 rounded-xl bg-[#050608] border border-white/10 space-y-2">
            <span className="font-semibold text-zinc-400 uppercase">Monthly Query Quota</span>
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-extrabold text-white">
                {queryCount.toLocaleString()}
              </span>
              <span className="text-zinc-500">/ {queryLimit.toLocaleString()}</span>
            </div>
            <div className="w-full bg-[#12141c] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#ccff00] h-full rounded-full transition-all shadow-[0_0_8px_#ccff00]"
                style={{ width: `${Math.min(100, (queryCount / (queryLimit || 1)) * 100)}%` }}
              />
            </div>
          </div>

          {/* Tokens */}
          <div className="p-4 rounded-xl bg-[#050608] border border-white/10 space-y-2">
            <span className="font-semibold text-zinc-400 uppercase">Tokens Processed</span>
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-extrabold text-white">
                {tokenCount > 1000 ? `${(tokenCount / 1000).toFixed(1)}k` : tokenCount}
              </span>
              <span className="text-zinc-500">/ {(tokenLimit / 1_000_000).toFixed(0)}M</span>
            </div>
            <div className="w-full bg-[#12141c] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#ccff00] h-full rounded-full transition-all shadow-[0_0_8px_#ccff00]"
                style={{ width: `${Math.min(100, (tokenCount / (tokenLimit || 1)) * 100)}%` }}
              />
            </div>
            {usage?.input_tokens !== undefined && usage?.output_tokens !== undefined && (
              <div className="flex justify-between text-[10px] text-zinc-500 pt-1">
                <span>Prompt: {usage.input_tokens.toLocaleString()}</span>
                <span>Gen: {usage.output_tokens.toLocaleString()}</span>
              </div>
            )}
          </div>

          {/* Vector Storage */}
          <div className="p-4 rounded-xl bg-[#050608] border border-white/10 space-y-2">
            <span className="font-semibold text-zinc-400 uppercase">Vector Storage Used</span>
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-extrabold text-white">
                {storageMb.toFixed(2)} MB
              </span>
              <span className="text-zinc-500">/ 1,000 MB</span>
            </div>
            <div className="w-full bg-[#12141c] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#ccff00] h-full rounded-full transition-all shadow-[0_0_8px_#ccff00]"
                style={{ width: `${Math.min(100, (storageMb / 1000) * 100)}%` }}
              />
            </div>
            {usage?.avg_latency_ms !== undefined && usage.avg_latency_ms > 0 && (
              <div className="flex justify-between text-[10px] text-zinc-500 pt-1">
                <span>Avg Latency:</span>
                <span className="text-zinc-300">{usage.avg_latency_ms.toFixed(0)}ms</span>
              </div>
            )}
          </div>
        </div>

        {/* Telemetry Savings & Cost Ledger */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-2 border-t border-white/5 text-xs font-mono">
          <div className="p-3 rounded-lg bg-[#050608]/60 border border-white/5 flex items-center justify-between">
            <span className="text-zinc-400">Direct LLM Model Spend</span>
            <span className="font-bold text-white">${(usage?.llm_cost ?? 0).toFixed(4)}</span>
          </div>
          <div className="p-3 rounded-lg bg-[#050608]/60 border border-white/5 flex items-center justify-between">
            <span className="text-zinc-400">Cost Saved via L1/L2 Cache</span>
            <span className="font-bold text-[#ccff00]">+${(usage?.cost_saved ?? 0).toFixed(4)}</span>
          </div>
          <div className="p-3 rounded-lg bg-[#050608]/60 border border-white/5 flex items-center justify-between">
            <span className="text-zinc-400">Cache Hit Rate</span>
            <span className="font-bold text-white">{((usage?.cache_hit_rate ?? 0) * 100).toFixed(1)}%</span>
          </div>
        </div>

        {/* Models Used Ledger */}
        {usage?.models_used && usage.models_used.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-white/5">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              Model Allocation &amp; Token Consumption
            </h4>
            <div className="divide-y divide-white/5 rounded-xl border border-white/10 overflow-hidden font-mono text-xs">
              {usage.models_used.map((m, idx) => (
                <div key={idx} className="p-3 bg-[#050608] flex items-center justify-between">
                  <span className="font-semibold text-zinc-200">{m.model}</span>
                  <div className="flex items-center gap-4 text-zinc-400 text-[11px]">
                    <span>{m.requests} queries</span>
                    <span>{m.tokens.toLocaleString()} tokens</span>
                    <span className="font-bold text-white">${m.cost.toFixed(4)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
