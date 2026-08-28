import React, { useState } from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient } from "@/types";
import { onboardClient } from "@/lib/api";
import {
  Building2,
  Cpu,
  Bot,
  KeyRound,
  CheckCircle2,
  Loader2,
  X,
  ShieldCheck,
  Zap,
} from "lucide-react";

export function OnboardingModal({
  isOpen,
  onClose,
  onClientCreated,
}: {
  isOpen: boolean;
  onClose: () => void;
  onClientCreated: (client: BusinessClient) => void;
}) {
  const [businessName, setBusinessName] = useState("");
  const [slug, setSlug] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [industry, setIndustry] = useState("E-Commerce");
  const [subscriptionTier, setSubscriptionTier] = useState<"starter" | "pro" | "enterprise">("pro");
  const [chatbotName, setChatbotName] = useState("");

  const [loading, setLoading] = useState(false);
  const [successData, setSuccessData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await onboardClient({
        business_name: businessName.trim(),
        slug: slug.trim() || undefined,
        contact_email: contactEmail.trim() || undefined,
        industry,
        subscription_tier: subscriptionTier,
        chatbot_name: chatbotName.trim() || undefined,
      });

      setSuccessData(res);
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
        monthlySpend: subscriptionTier === "pro" ? 99.0 : subscriptionTier === "starter" ? 29.0 : 299.0,
        chatbotCount: 1,
        knowledgeBaseCount: 1,
        createdAt: res.tenant.created_at,
        updatedAt: res.tenant.updated_at,
      };
      onClientCreated(newClient);
    } catch (err: any) {
      console.error("Onboarding failed:", err);
      setError(err.message || "Failed to provision business client.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-fade-in">
      <div className="w-full max-w-xl rounded-2xl border border-[#27272a] bg-[#121215] p-8 shadow-2xl space-y-6 animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#27272a]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 flex items-center justify-center text-xl font-bold">
              <Cpu size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {successData ? "Business Client Provisioned" : "Provision Business Client"}
              </h3>
              <p className="text-xs text-zinc-400">
                {successData
                  ? "Your dedicated RAG chatbot service is active and ready"
                  : "Provision isolated tenant partition, assigned chatbot agent & starter knowledge base"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs">
            {error}
          </div>
        )}

        {successData ? (
          <div className="space-y-5 text-xs">
            <div className="p-4 rounded-xl bg-blue-600/10 border border-blue-500/30 space-y-2">
              <div className="flex items-center gap-2 text-blue-400 font-bold">
                <CheckCircle2 size={16} />
                <span>Auto-provisioning Complete</span>
              </div>
              <p className="text-zinc-300">
                Created Business Client <strong className="text-white">{successData.tenant.name}</strong>, assigned chatbot <strong className="text-white">{chatbotName || `${successData.tenant.name} Assistant`}</strong>, and attached the default Knowledge Base.
              </p>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#09090b] border border-[#27272a] space-y-1">
                <span className="text-[10px] text-zinc-400 block font-semibold">Client Bearer API Key</span>
                <span className="font-mono text-blue-400 text-xs block select-all">
                  {successData.api_key}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#09090b] border border-[#27272a] space-y-1">
                <span className="text-[10px] text-zinc-400 block font-semibold">Assigned Chatbot ID</span>
                <span className="font-mono text-zinc-300 text-xs block select-all">
                  {successData.chatbot_id}
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all shadow-md cursor-pointer"
              >
                Enter Business Workspace ➔
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-zinc-300 mb-1">Company / Business Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Apex Global Solutions"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090b] border border-[#27272a] text-white outline-none focus:border-blue-500 font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-zinc-300 mb-1">Domain Slug (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. apex-global"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090b] border border-[#27272a] text-white outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-zinc-300 mb-1">Industry</label>
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090b] border border-[#27272a] text-white outline-none focus:border-blue-500 font-medium"
                >
                  <option value="E-Commerce">E-Commerce & Retail</option>
                  <option value="Healthcare">Healthcare & Biotech</option>
                  <option value="Finance">Financial Services / Fintech</option>
                  <option value="SaaS">SaaS & Cloud Software</option>
                  <option value="Legal">Legal & Compliance</option>
                  <option value="Education">Education & EdTech</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-zinc-300 mb-1">Billing Contact Email</label>
              <input
                type="email"
                placeholder="billing@company.com"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090b] border border-[#27272a] text-white outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-zinc-300 mb-1">Assigned Chatbot Name (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Apex Customer Care Bot"
                value={chatbotName}
                onChange={(e) => setChatbotName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090b] border border-[#27272a] text-white outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-zinc-300 mb-1.5">Subscription Tier</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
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
                        ? "border-blue-500 bg-blue-600/15 shadow-xs"
                        : "border-[#27272a] bg-[#09090b] hover:bg-zinc-800"
                    )}
                  >
                    <span className="font-bold text-white block text-[11px]">{tier.name}</span>
                    <span className="text-[10px] text-blue-400 font-mono">{tier.price}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !businessName.trim()}
                className="flex items-center gap-2 px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
              >
                {loading && <Loader2 size={14} className="animate-spin" />}
                <span>{loading ? "Provisioning..." : "Provision Client"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
