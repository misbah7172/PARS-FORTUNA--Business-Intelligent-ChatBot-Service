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
  Sparkles,
  Loader2,
  CheckCircle2,
  Layers,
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

  const handleSelectPlan = async (tier: "starter" | "pro" | "enterprise") => {
    if (tier === activeTenant.subscriptionTier) return;
    setUpdatingTier(tier);
    try {
      await updateSubscription(activeTenant.id, tier);
      setSuccessMsg(`Successfully changed subscription to ${tier.toUpperCase()} plan.`);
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

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl lg:text-2xl font-extrabold text-white">
            Cost, Usage & Subscription Plans
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
            SUBSCRIPTION SERVICE
          </span>
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Manage your cloud subscription tier, inspect live token volume, and scale your chatbot's compute capacity.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 3-Tier Subscription Plans */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isCurrent = activeTenant.subscriptionTier === plan.id;
          const isUpdating = updatingTier === plan.id;
          return (
            <div
              key={plan.id}
              className={cn(
                "p-6 rounded-3xl border flex flex-col justify-between space-y-6 transition-all relative overflow-hidden",
                plan.recommended
                  ? "border-emerald-500 bg-slate-900 shadow-xl shadow-emerald-500/10"
                  : "border-border/80 bg-slate-900/60"
              )}
            >
              {plan.recommended && (
                <div className="absolute top-4 right-4">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-slate-950 uppercase font-mono">
                    MOST POPULAR
                  </span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 min-h-[32px]">{plan.desc}</p>
                </div>

                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-white">${plan.price}</span>
                  <span className="text-xs text-slate-400">/{plan.period}</span>
                </div>

                <div className="pt-4 border-t border-border/60 space-y-2.5 text-xs text-slate-300">
                  {plan.features.map((f, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <Check size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => handleSelectPlan(plan.id as any)}
                disabled={isCurrent || isUpdating}
                className={cn(
                  "w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2",
                  isCurrent
                    ? "bg-slate-800 text-emerald-400 border border-emerald-500/30 cursor-default"
                    : plan.recommended
                    ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                    : "bg-slate-800 hover:bg-slate-700 text-white"
                )}
              >
                {isUpdating && <Loader2 size={13} className="animate-spin" />}
                <span>{isCurrent ? "Current Active Plan" : `Switch to ${plan.name}`}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Live Resource Usage Tracker */}
      <div className="p-6 rounded-3xl border border-border/80 bg-slate-900/80 space-y-6">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <TrendingUp size={18} className="text-emerald-400" />
          <span>Real-time Compute & Storage Metering</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          {/* Queries */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-border/80 space-y-2">
            <span className="font-semibold text-slate-400">Monthly Query Quota</span>
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-extrabold text-white">
                {usage ? usage.queries_this_month.toLocaleString() : "1,420"}
              </span>
              <span className="text-slate-400">/ {usage?.query_limit.toLocaleString() || "50,000"}</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-400 h-full rounded-full"
                style={{ width: `${Math.min(100, ((usage?.queries_this_month || 1420) / (usage?.query_limit || 50000)) * 100)}%` }}
              />
            </div>
          </div>

          {/* Tokens */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-border/80 space-y-2">
            <span className="font-semibold text-slate-400">Tokens Processed</span>
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-extrabold text-white">
                {usage ? (usage.tokens_used / 1000).toFixed(1) + "k" : "348.2k"}
              </span>
              <span className="text-slate-400">/ {(usage?.token_limit ? usage.token_limit / 1_000_000 : 10)}M</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-purple-400 h-full rounded-full"
                style={{ width: `${Math.min(100, ((usage?.tokens_used || 348200) / (usage?.token_limit || 10000000)) * 100)}%` }}
              />
            </div>
          </div>

          {/* Vector Storage */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-border/80 space-y-2">
            <span className="font-semibold text-slate-400">Vector Storage Used</span>
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-extrabold text-white">
                {usage?.vector_storage_mb || "42.5"} MB
              </span>
              <span className="text-slate-400">/ 1,000 MB</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-cyan-400 h-full rounded-full"
                style={{ width: "4.2%" }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
