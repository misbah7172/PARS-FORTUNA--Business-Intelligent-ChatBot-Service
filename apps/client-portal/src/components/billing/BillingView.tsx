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
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#161820] text-[#00e5ff] border border-[#1e212b] font-semibold uppercase">
            SUBSCRIPTION SERVICE
          </span>
        </div>
        <p className="text-xs text-[#8a8d9b] mt-1">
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
                  ? "border-[#00e5ff] bg-[#0b0d12] shadow-xl shadow-[#00e5ff]/10"
                  : "border-[#1e212b] bg-[#0b0d12]"
              )}
            >
              {plan.recommended && (
                <div className="absolute top-3.5 right-3.5">
                  <span className="px-2 py-0.5 rounded text-[8px] font-bold bg-[#00e5ff] text-[#08090c] uppercase font-mono">
                    RECOMMENDED
                  </span>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <h3 className="text-base font-bold text-white font-mono">{plan.name}</h3>
                  <p className="text-[11px] text-[#8a8d9b] mt-0.5 min-h-[30px]">{plan.desc}</p>
                </div>

                <div className="flex items-baseline gap-1 font-mono">
                  <span className="text-2xl font-extrabold text-white">${plan.price}</span>
                  <span className="text-[11px] text-[#8a8d9b]">/{plan.period}</span>
                </div>

                <div className="pt-3 border-t border-[#1e212b] space-y-2 text-[11px] text-zinc-300">
                  {plan.features.map((f, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Check size={13} className="text-[#00e5ff] shrink-0 mt-0.5" />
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
                    ? "bg-[#0e1015] text-[#00e5ff] border border-[#00e5ff]/30 cursor-default"
                    : plan.recommended
                    ? "bg-[#00e5ff] hover:bg-[#33ebff] text-[#08090c] shadow-md"
                    : "bg-[#0e1015] hover:bg-[#161820] border border-[#1e212b] text-white"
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
      <div className="p-6 rounded-2xl border border-[#1e212b] bg-[#0b0d12] space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2 font-mono">
            <TrendingUp size={18} className="text-[#00e5ff]" />
            <span>Real-time Compute &amp; Storage Metering (Live Calculations)</span>
          </h3>
          <span className="text-xs font-mono text-[#8a8d9b]">
            Total Monthly Spend: <strong className="text-white">${totalBill.toFixed(2)}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-mono">
          {/* Queries */}
          <div className="p-4 rounded-xl bg-[#0e1015] border border-[#1e212b] space-y-2">
            <span className="font-semibold text-[#8a8d9b] uppercase">Monthly Query Quota</span>
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-extrabold text-white">
                {queryCount.toLocaleString()}
              </span>
              <span className="text-[#8a8d9b]">/ {queryLimit.toLocaleString()}</span>
            </div>
            <div className="w-full bg-[#161820] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#00e5ff] h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, (queryCount / (queryLimit || 1)) * 100)}%` }}
              />
            </div>
          </div>

          {/* Tokens */}
          <div className="p-4 rounded-xl bg-[#0e1015] border border-[#1e212b] space-y-2">
            <span className="font-semibold text-[#8a8d9b] uppercase">Tokens Processed</span>
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-extrabold text-white">
                {tokenCount > 1000 ? `${(tokenCount / 1000).toFixed(1)}k` : tokenCount}
              </span>
              <span className="text-[#8a8d9b]">/ {(tokenLimit / 1_000_000).toFixed(0)}M</span>
            </div>
            <div className="w-full bg-[#161820] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#00e5ff] h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, (tokenCount / (tokenLimit || 1)) * 100)}%` }}
              />
            </div>
          </div>

          {/* Vector Storage */}
          <div className="p-4 rounded-xl bg-[#0e1015] border border-[#1e212b] space-y-2">
            <span className="font-semibold text-[#8a8d9b] uppercase">Vector Storage Used</span>
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-extrabold text-white">
                {storageMb.toFixed(2)} MB
              </span>
              <span className="text-[#8a8d9b]">/ 1,000 MB</span>
            </div>
            <div className="w-full bg-[#161820] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#00e5ff] h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, (storageMb / 1000) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
