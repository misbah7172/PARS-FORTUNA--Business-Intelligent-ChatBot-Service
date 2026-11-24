import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import type { BusinessClient } from "@/types";
import { onboardClient } from "@/lib/api";
import {
  Building2,
  Cpu,
  Bot,
  KeyRound,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Zap,
  ArrowRight,
  Sparkles,
} from "lucide-react";

export function BusinessSetupModal({
  isOpen,
  onSetupComplete,
}: {
  isOpen: boolean;
  onSetupComplete: (client: BusinessClient) => void;
}) {
  const { user, setUserTenant } = useAuth();

  const [businessName, setBusinessName] = useState("");
  const [slug, setSlug] = useState("");
  const [industry, setIndustry] = useState("SaaS");
  const [subscriptionTier, setSubscriptionTier] = useState<"free" | "starter" | "pro" | "enterprise">("pro");
  const [chatbotName, setChatbotName] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleNameChange = (val: string) => {
    setBusinessName(val);
    if (!slug || slug === businessName.toLowerCase().replace(/[^a-z0-9]+/g, "-")) {
      setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await onboardClient({
        business_name: businessName.trim(),
        slug: slug.trim() || undefined,
        contact_email: user?.email || undefined,
        industry,
        subscription_tier: subscriptionTier,
        chatbot_name: chatbotName.trim() || undefined,
      });

      const newClient: BusinessClient = {
        id: res.tenant.id,
        name: res.tenant.name,
        slug: res.tenant.slug,
        apiKey: res.api_key,
        isActive: res.tenant.is_active,
        industry: res.tenant.industry,
        contactEmail: res.tenant.contact_email,
        subscriptionTier,
        subscriptionStatus: "active",
        monthlySpend: subscriptionTier === "free" ? 0.0 : subscriptionTier === "pro" ? 99.0 : subscriptionTier === "starter" ? 29.0 : 299.0,
        chatbotCount: 1,
        knowledgeBaseCount: 1,
        createdAt: res.tenant.created_at,
        updatedAt: res.tenant.updated_at,
      };

      setUserTenant(newClient);
      onSetupComplete(newClient);
    } catch (err: any) {
      console.error("Onboarding failed:", err);
      setError(err.message || "Failed to configure and provision business client partition.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 animate-fade-in font-['Google_Sans',sans-serif]">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#090a0f] p-8 shadow-2xl space-y-6 animate-scale-in">
        {/* Header */}
        <div className="space-y-2 text-center pb-4 border-b border-white/10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ccff00]/10 border border-[#ccff00]/30 text-[#ccff00] text-xs font-semibold font-mono shadow-[0_0_12px_rgba(204,255,0,0.15)]">
            <ShieldCheck size={14} />
            <span>STEP 1: FIRST-TIME BUSINESS SETUP</span>
          </div>
          <h2 className="text-xl font-extrabold text-white font-mono">
            Configure Your Business Console
          </h2>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Welcome, <strong className="text-white">{user?.displayName || user?.email}</strong>. Configure your business profile below to automatically provision your dedicated tenant partition, chatbot agent, and isolated knowledge base.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs font-mono">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-mono">
          <div>
            <label className="block font-semibold text-zinc-300 mb-1">Company / Business Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Apex Global Solutions"
              value={businessName}
              onChange={(e) => handleNameChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-white outline-none focus:border-[#ccff00] font-medium transition-colors"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-zinc-300 mb-1">Partition Slug (URL Identifier)</label>
              <input
                type="text"
                placeholder="apex-global"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-white outline-none focus:border-[#ccff00] text-xs transition-colors"
              />
            </div>

            <div>
              <label className="block font-semibold text-zinc-300 mb-1">Industry Sector</label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-white outline-none focus:border-[#ccff00] font-medium transition-colors"
              >
                <option value="SaaS">SaaS &amp; Software</option>
                <option value="E-Commerce">E-Commerce &amp; Retail</option>
                <option value="Finance">Financial Services</option>
                <option value="Healthcare">Healthcare &amp; Bio</option>
                <option value="Legal">Legal &amp; Compliance</option>
                <option value="Other">Other Industry</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-zinc-300 mb-1">Assigned AI Chatbot Name</label>
            <input
              type="text"
              placeholder={businessName ? `${businessName} Assistant` : "e.g. Apex Support Assistant"}
              value={chatbotName}
              onChange={(e) => setChatbotName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-white outline-none focus:border-[#ccff00] transition-colors"
            />
          </div>

          <div>
            <label className="block font-semibold text-zinc-300 mb-1.5">Initial Subscription Tier</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
              {[
                { id: "free", name: "Free Tier", price: "$0/mo" },
                { id: "starter", name: "Starter", price: "$29/mo" },
                { id: "pro", name: "Pro RAG", price: "$99/mo", recommended: true },
                { id: "enterprise", name: "Enterprise", price: "$299/mo" },
              ].map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setSubscriptionTier(tier.id as any)}
                  className={cn(
                    "p-2.5 rounded-lg border text-center transition-all cursor-pointer",
                    subscriptionTier === tier.id
                      ? "border-[#ccff00] bg-[#ccff00]/15 shadow-xs"
                      : "border-white/10 bg-[#050608] hover:bg-[#12141c]"
                  )}
                >
                  <span className="font-bold text-white block text-[11px]">{tier.name}</span>
                  <span className="text-[10px] text-[#ccff00] font-bold">{tier.price}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex justify-end">
            <button
              type="submit"
              disabled={loading || !businessName.trim()}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#ccff00] hover:bg-[#d9ff33] text-[#050608] font-bold transition-all shadow-[0_0_15px_rgba(204,255,0,0.25)] hover:shadow-[0_0_22px_rgba(204,255,0,0.4)] cursor-pointer disabled:opacity-50"
            >
              {loading && <Loader2 size={14} className="animate-spin text-[#050608]" />}
              <span>{loading ? "Provisioning Tenant & Chatbot..." : "Provision & Launch Console"}</span>
              {!loading && <ArrowRight size={14} />}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
