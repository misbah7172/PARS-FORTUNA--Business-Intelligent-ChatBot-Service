import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useTenants, useChatbots } from "@/hooks/useApi";
import { useAppStore } from "@/store/appStore";
import { getTenantUsage } from "@/lib/api";
import type { BusinessClient, ClientUsage } from "@/types";
import {
  Building2,
  Plus,
  Search,
  Key,
  Copy,
  Check,
  Code2,
  Bot,
  Database,
  Trash2,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  X,
  Mail,
  ChevronRight,
  Loader2,
  TrendingUp,
  DollarSign,
  Activity,
  Zap,
} from "lucide-react";

export function TenantManager() {
  const { tenants, loading, add, remove, regenerateKey } = useTenants();
  const { chatbots } = useChatbots();
  const { setActiveSection } = useAppStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [handoffTenant, setHandoffTenant] = useState<BusinessClient | null>(null);
  const [usageTenant, setUsageTenant] = useState<BusinessClient | null>(null);
  const [rotatingKeyId, setRotatingKeyId] = useState<string | null>(null);

  const filteredTenants = tenants.filter(
    (t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.industry.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleRotateKey = async (id: string) => {
    setRotatingKeyId(id);
    try {
      const updated = await regenerateKey(id);
      if (handoffTenant && handoffTenant.id === id) {
        setHandoffTenant(updated);
      }
    } finally {
      setRotatingKeyId(null);
    }
  };

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      {/* Header */}
      <div className="p-6 lg:p-8 border-b border-border/80 bg-card/40 shrink-0 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl lg:text-2xl font-bold tracking-tight text-foreground">
                Business Clients & Tenants
              </h1>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                {tenants.length} Businesses
              </span>
            </div>
            <p className="text-xs lg:text-sm text-muted-foreground mt-1">
              Maintain isolated business client accounts, manage dedicated API keys, and generate integration packages
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 shadow-xs transition-all self-start sm:self-auto cursor-pointer"
          >
            <Plus size={15} />
            <span>Add Business Client</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search businesses by name, slug, or industry..."
            className="w-full pl-9 pr-4 py-2 text-xs lg:text-sm rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Content Grid */}
      <div className="flex-1 overflow-y-auto p-6 lg:p-8">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-muted-foreground gap-2 text-xs">
            <Loader2 size={16} className="animate-spin" />
            <span>Loading business accounts...</span>
          </div>
        ) : filteredTenants.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border-2 border-dashed border-border max-w-lg mx-auto mt-8">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-3 text-muted-foreground">
              <Building2 size={24} />
            </div>
            <h3 className="text-sm font-bold text-foreground">No Business Clients Found</h3>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Add your first business client to generate unique API keys and isolate their chatbots and documents.
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 cursor-pointer"
            >
              <Plus size={14} />
              <span>Add Business Client</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredTenants.map((client) => (
              <div
                key={client.id}
                className="p-5 rounded-2xl border border-border bg-card hover:border-border/80 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-primary/10 text-primary shrink-0 font-bold text-base">
                        <Building2 size={20} />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-foreground">{client.name}</h3>
                        <p className="text-[11px] font-mono text-muted-foreground">{client.slug}</p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "text-[10px] px-2 py-0.5 rounded-full font-medium border",
                        client.isActive
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200/50"
                          : "bg-muted text-muted-foreground border-border"
                      )}
                    >
                      {client.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  {client.industry && (
                    <div className="mb-3">
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                        {client.industry}
                      </span>
                    </div>
                  )}

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-2 my-3 text-xs">
                    <div className="p-2.5 rounded-xl bg-muted/40 border border-border/50">
                      <div className="flex items-center gap-1.5 text-muted-foreground text-[10px]">
                        <Bot size={12} />
                        <span>Chatbots</span>
                      </div>
                      <div className="font-bold text-foreground mt-0.5">{client.chatbotCount} Active</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-muted/40 border border-border/50">
                      <div className="flex items-center gap-1.5 text-muted-foreground text-[10px]">
                        <Database size={12} />
                        <span>Knowledge Bases</span>
                      </div>
                      <div className="font-bold text-foreground mt-0.5">{client.knowledgeBaseCount} Collections</div>
                    </div>
                  </div>

                  {/* Plan & Spend Badge */}
                  <div className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-xl bg-muted/40 border border-border/50 font-mono my-2.5">
                    <span className="text-muted-foreground">Tier: <strong className="text-foreground capitalize">{client.subscriptionTier || "Pro"}</strong></span>
                    <span className="text-primary font-semibold">${client.monthlySpend || 99}/mo</span>
                  </div>

                  {/* Tenant ID Badge */}
                  <div className="p-2.5 rounded-xl bg-background border border-border font-mono text-[10px] text-muted-foreground flex items-center justify-between mb-4">
                    <span className="truncate">ID: {client.id}</span>
                    <ShieldCheck size={13} className="text-emerald-500 shrink-0 ml-1" />
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="flex items-center justify-between pt-3 border-t border-border/60 text-xs">
                  <button
                    onClick={() => handleRotateKey(client.id)}
                    disabled={rotatingKeyId === client.id}
                    className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    title="Regenerate Client API Key"
                  >
                    <RefreshCw size={11} className={cn(rotatingKeyId === client.id && "animate-spin")} />
                    <span>Rotate Key</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setUsageTenant(client)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 font-medium transition-colors cursor-pointer text-[11px]"
                      title="View Metering & Cost Ledger"
                    >
                      <TrendingUp size={12} />
                      <span>Billing</span>
                    </button>
                    <button
                      onClick={() => setHandoffTenant(client)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 font-medium transition-colors cursor-pointer text-[11px]"
                    >
                      <Key size={12} />
                      <span>Integration Handoff</span>
                    </button>
                    <button
                      onClick={() => remove(client.id)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                      title="Delete Business Client"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Tenant Modal */}
      {showCreateModal && (
        <CreateTenantModal
          onClose={() => setShowCreateModal(false)}
          onCreate={async (payload) => {
            await add(payload);
            setShowCreateModal(false);
          }}
        />
      )}

      {/* Handoff Credentials Modal */}
      {handoffTenant && (
        <TenantHandoffModal
          tenant={handoffTenant}
          chatbots={chatbots}
          onRotateKey={handleRotateKey}
          onClose={() => setHandoffTenant(null)}
        />
      )}

      {/* Tenant Metering & Billing Modal */}
      {usageTenant && (
        <TenantUsageModal
          tenant={usageTenant}
          onClose={() => setUsageTenant(null)}
        />
      )}
    </div>
  );
}

// ── Tenant Metering & Billing Modal ──

function TenantUsageModal({
  tenant,
  onClose,
}: {
  tenant: BusinessClient;
  onClose: () => void;
}) {
  const [usage, setUsage] = useState<ClientUsage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const data = await getTenantUsage(tenant.id);
        setUsage(data);
      } catch (err) {
        console.error("Failed to load tenant usage:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [tenant.id]);

  const queryCount = usage?.queries_this_month ?? 0;
  const queryLimit = usage?.query_limit ?? 50000;
  const tokenCount = usage?.tokens_used ?? 0;
  const tokenLimit = usage?.token_limit ?? 10000000;
  const storageMb = usage?.vector_storage_mb ?? 0.0;
  const totalBill = usage?.estimated_total_bill ?? (tenant.monthlySpend || 99.0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in font-sans">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5 animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500">
              <TrendingUp size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Tenant Metering &amp; Spend — {tenant.name}
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Plan: <strong className="text-foreground capitalize">{tenant.subscriptionTier || "Pro"}</strong> ({tenant.subscriptionStatus || "active"})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48 gap-2 text-xs text-muted-foreground">
            <Loader2 size={16} className="animate-spin text-primary" />
            <span>Calculating real-time telemetry...</span>
          </div>
        ) : (
          <div className="space-y-4 text-xs font-mono">
            {/* Top Stat Overview */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-muted/40 border border-border/60 space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase">Estimated Bill</span>
                <div className="text-base font-extrabold text-foreground">${totalBill.toFixed(2)}</div>
                <span className="text-[9px] text-muted-foreground">Base: ${usage?.base_cost ?? 99}/mo</span>
              </div>
              <div className="p-3 rounded-xl bg-muted/40 border border-border/60 space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase">Direct LLM Cost</span>
                <div className="text-base font-extrabold text-emerald-500">${(usage?.llm_cost ?? 0).toFixed(4)}</div>
                <span className="text-[9px] text-emerald-600 dark:text-emerald-400">Saved: +${(usage?.cost_saved ?? 0).toFixed(4)}</span>
              </div>
              <div className="p-3 rounded-xl bg-muted/40 border border-border/60 space-y-1 col-span-2 sm:col-span-1">
                <span className="text-[10px] text-muted-foreground uppercase">Cache Hit Rate</span>
                <div className="text-base font-extrabold text-foreground">{((usage?.cache_hit_rate ?? 0) * 100).toFixed(1)}%</div>
                <span className="text-[9px] text-muted-foreground">Avg Latency: {(usage?.avg_latency_ms ?? 0).toFixed(0)}ms</span>
              </div>
            </div>

            {/* Quota Progress Bars */}
            <div className="p-4 rounded-xl bg-muted/20 border border-border/60 space-y-3">
              {/* Queries */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Queries Quota:</span>
                  <span className="font-semibold text-foreground">
                    {queryCount.toLocaleString()} / {queryLimit.toLocaleString()}
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-primary h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, (queryCount / (queryLimit || 1)) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Tokens */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Tokens Processed:</span>
                  <span className="font-semibold text-foreground">
                    {tokenCount.toLocaleString()} / {tokenLimit.toLocaleString()}
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, (tokenCount / (tokenLimit || 1)) * 100)}%` }}
                  />
                </div>
                {usage?.input_tokens !== undefined && usage?.output_tokens !== undefined && (
                  <div className="flex justify-between text-[10px] text-muted-foreground pt-0.5">
                    <span>Prompt Tokens: {usage.input_tokens.toLocaleString()}</span>
                    <span>Completion Tokens: {usage.output_tokens.toLocaleString()}</span>
                  </div>
                )}
              </div>

              {/* Storage */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Vector Storage Used:</span>
                  <span className="font-semibold text-foreground">{storageMb.toFixed(2)} MB / 1,000 MB</span>
                </div>
                <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-indigo-500 h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, (storageMb / 1000) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Model Breakdown */}
            {usage?.models_used && usage.models_used.length > 0 && (
              <div className="space-y-2 pt-2">
                <h4 className="text-[11px] font-bold text-foreground uppercase tracking-wide">
                  Model Allocation Breakdown
                </h4>
                <div className="divide-y divide-border/60 rounded-xl border border-border/60 overflow-hidden text-[11px]">
                  {usage.models_used.map((m, idx) => (
                    <div key={idx} className="p-2.5 bg-card flex items-center justify-between">
                      <span className="font-semibold text-foreground">{m.model}</span>
                      <div className="flex items-center gap-3 text-muted-foreground text-[10px]">
                        <span>{m.requests} reqs</span>
                        <span>{m.tokens.toLocaleString()} toks</span>
                        <span className="font-bold text-foreground">${m.cost.toFixed(4)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Create Tenant Modal Dialog ──

function CreateTenantModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (payload: { name: string; slug: string; industry?: string; contact_email?: string }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [industry, setIndustry] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slug || slug === name.toLowerCase().replace(/[^a-z0-9]+/g, "-")) {
      setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) return;
    setLoading(true);
    try {
      await onCreate({
        name: name.trim(),
        slug: slug.trim(),
        industry: industry.trim() || undefined,
        contact_email: contactEmail.trim() || undefined,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4 animate-scale-in">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 text-primary">
              <Building2 size={17} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">Add New Business Client</h2>
              <p className="text-[11px] text-muted-foreground">Provisions an isolated tenant partition and API key</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-foreground mb-1">Company / Client Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Acme Corporation"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block font-semibold text-foreground mb-1">Slug Identifier *</label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9\-]/g, ""))}
              placeholder="e.g. acme-corp"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background font-mono text-foreground outline-none focus:border-primary"
            />
            <p className="text-[10px] text-muted-foreground mt-1">Used in API key prefixes: <code className="font-mono">pf_live_{slug || "slug"}_...</code></p>
          </div>

          <div>
            <label className="block font-semibold text-foreground mb-1">Industry / Category (Optional)</label>
            <input
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g. Healthcare, E-Commerce, Financial Services"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block font-semibold text-foreground mb-1">Technical Contact Email (Optional)</label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="e.g. tech@acme.com"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium rounded-xl border border-border hover:bg-muted text-foreground transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim() || !slug.trim()}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer shadow-xs"
            >
              {loading && <Loader2 size={13} className="animate-spin" />}
              <span>Provision Client Account</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Client Integration Handoff Modal ──

function TenantHandoffModal({
  tenant,
  chatbots,
  onRotateKey,
  onClose,
}: {
  tenant: BusinessClient;
  chatbots: any[];
  onRotateKey: (id: string) => Promise<void>;
  onClose: () => void;
}) {
  const { setActiveSection } = useAppStore();
  const assignedChatbots = chatbots.filter((b) => b.tenantId === tenant.id);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [codeTab, setCodeTab] = useState<"curl" | "js" | "python">("curl");
  const [selectedBotId, setSelectedBotId] = useState<string>(
    assignedChatbots[0]?.id || ""
  );

  const baseUrl = "http://127.0.0.1:8000/api/v1";

  const effectiveBotId = selectedBotId || assignedChatbots[0]?.id || "<ASSIGNED_CHATBOT_ID>";

  const copyToClipboard = (text: string, keyName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(keyName);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const curlSnippet = `# 1. Create User Session
curl -X POST ${baseUrl}/conversations \\
  -H "Authorization: Bearer ${tenant.apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"chatbot_id": "${effectiveBotId}", "title": "Customer Inquiry"}'

# 2. Stream AI Response (SSE)
curl -N -X POST ${baseUrl}/chat \\
  -H "Authorization: Bearer ${tenant.apiKey}" \\
  -H "Content-Type: application/json" \\
  -H "Accept: text/event-stream" \\
  -d '{"conversationId": "<CONVERSATION_ID>", "message": "Hello!", "stream": true}'`;

  const jsSnippet = `const API_BASE = "${baseUrl}";
const CHATBOT_ID = "${effectiveBotId}";
const API_KEY = "${tenant.apiKey}";

// 1. Create Session
const sessionRes = await fetch(\`\${API_BASE}/conversations\`, {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${API_KEY}\`,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ chatbot_id: CHATBOT_ID, title: "Website Visitor" })
});
const { id: conversationId } = await sessionRes.json();

// 2. Stream Answer in Real-time
const chatRes = await fetch(\`\${API_BASE}/chat\`, {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${API_KEY}\`,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    conversationId,
    message: "What are your warranty policies?",
    stream: true
  })
});

const reader = chatRes.body.getReader();
const decoder = new TextDecoder();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  console.log(decoder.decode(value));
}`;

  const pythonSnippet = `import requests

API_BASE = "${baseUrl}"
CHATBOT_ID = "${effectiveBotId}"
API_KEY = "${tenant.apiKey}"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

# 1. Create session
conv = requests.post(f"{API_BASE}/conversations", headers=headers, json={
    "chatbot_id": CHATBOT_ID,
    "title": "Support Session"
}).json()
conversation_id = conv["id"]

# 2. Ask chatbot
response = requests.post(f"{API_BASE}/chat", headers=headers, json={
    "conversationId": conversation_id,
    "message": "Explain your refund policy.",
    "stream": False
}).json()

print("AI Response:", response["content"])`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
      <div className="w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5 animate-scale-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary/10 text-primary font-bold">
              <Building2 size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">{tenant.name} — Client Integration Package</h2>
              <p className="text-xs text-muted-foreground">Unique credentials and snippets to hand over to this client</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Credentials Grid */}
        <div className="space-y-3 text-xs">
          {/* Base URL */}
          <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
            <div className="flex justify-between font-semibold">
              <span className="text-foreground">1. Base API URL (Shared Gateway)</span>
              <span className="text-[10px] text-muted-foreground">Endpoint</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={baseUrl}
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-border bg-background font-mono text-[11px] text-foreground outline-none select-all"
              />
              <button
                onClick={() => copyToClipboard(baseUrl, "url")}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer text-xs"
              >
                {copiedKey === "url" ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                <span>{copiedKey === "url" ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          {/* Client API Key */}
          <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
            <div className="flex justify-between font-semibold">
              <span className="text-foreground">2. Client API Key (Unique to {tenant.name})</span>
              <span className="text-[10px] text-emerald-600 font-medium">Active Bearer Token</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={tenant.apiKey}
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-border bg-background font-mono text-[11px] text-foreground outline-none select-all"
              />
              <button
                onClick={() => copyToClipboard(tenant.apiKey, "key")}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer text-xs"
              >
                {copiedKey === "key" ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                <span>{copiedKey === "key" ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          {/* Tenant ID */}
          <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
            <div className="flex justify-between font-semibold">
              <span className="text-foreground">3. Tenant Identifier (Unique Database Partition)</span>
              <span className="text-[10px] text-muted-foreground">Data Isolation UUID</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={tenant.id}
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-border bg-background font-mono text-[11px] text-foreground outline-none select-all"
              />
              <button
                onClick={() => copyToClipboard(tenant.id, "tenantId")}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer text-xs"
              >
                {copiedKey === "tenantId" ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                <span>{copiedKey === "tenantId" ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          {/* Chatbot Selector or Empty Warning */}
          {assignedChatbots.length === 0 ? (
            <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 space-y-2.5">
              <div className="flex items-center gap-2 font-bold text-xs">
                <Bot size={16} className="text-amber-600 dark:text-amber-400" />
                <span>No Chatbot Agent Assigned to {tenant.name} Yet</span>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Each business only uses its own assigned chatbot agent and attached knowledge bases. Go to the Chatbot Builder to create and assign an AI agent for this client.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setActiveSection("chatbots");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-semibold text-xs cursor-pointer shadow-2xs hover:opacity-90 transition-opacity"
              >
                <Plus size={13} />
                <span>Create Chatbot in Builder</span>
              </button>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1.5">
              <div className="flex justify-between font-semibold">
                <span className="text-foreground">4. Assigned Chatbot Agent ({assignedChatbots.length} Available)</span>
                <span className="text-[10px] text-emerald-600 font-medium">Isolated to {tenant.name}</span>
              </div>
              <select
                value={selectedBotId || assignedChatbots[0]?.id}
                onChange={(e) => setSelectedBotId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-border bg-background font-medium text-foreground outline-none text-xs"
              >
                {assignedChatbots.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.avatar} {b.name} (ID: {b.id})
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  readOnly
                  value={effectiveBotId}
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-border bg-background font-mono text-[11px] text-foreground outline-none select-all"
                />
                <button
                  onClick={() => copyToClipboard(effectiveBotId, "botId")}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer text-xs"
                >
                  {copiedKey === "botId" ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  <span>{copiedKey === "botId" ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>
          )}

          {/* Code Snippet Box */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-foreground">Ready-to-Send Client Code Snippet</span>
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-muted border border-border">
                {(["curl", "js", "python"] as const).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => setCodeTab(lang)}
                    className={cn(
                      "px-2 py-0.5 text-[10px] font-medium rounded-md uppercase transition-colors cursor-pointer",
                      codeTab === lang
                        ? "bg-card text-foreground font-semibold shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative rounded-xl border border-border bg-muted/50 p-3.5 font-mono text-[10px] overflow-x-auto">
              <pre className="text-foreground whitespace-pre">
                {codeTab === "curl" && curlSnippet}
                {codeTab === "js" && jsSnippet}
                {codeTab === "python" && pythonSnippet}
              </pre>
              <button
                onClick={() =>
                  copyToClipboard(
                    codeTab === "curl" ? curlSnippet : codeTab === "js" ? jsSnippet : pythonSnippet,
                    "code"
                  )
                }
                className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 text-[10px] font-medium rounded-md border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
              >
                {copiedKey === "code" ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
                <span>{copiedKey === "code" ? "Copied" : "Copy Snippet"}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center pt-3 border-t border-border">
          <button
            onClick={() => onRotateKey(tenant.id)}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <RefreshCw size={12} />
            <span>Regenerate API Key</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
