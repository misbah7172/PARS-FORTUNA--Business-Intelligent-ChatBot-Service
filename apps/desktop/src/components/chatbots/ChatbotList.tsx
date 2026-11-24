import { useState } from "react";
import { cn } from "@/lib/utils";
import { useChatbots, useKnowledgeBases, useTenants } from "@/hooks/useApi";
import type { Chatbot, KnowledgeBase } from "@/types";
import {
  Plus,
  Search,
  Settings,
  MoreHorizontal,
  Bot,
  Database,
  MessageSquare,
  Clock,
  ChevronRight,
  X,
  Save,
  ArrowLeft,
  Sliders,
  Cpu,
  Layers,
  Sparkles,
  Trash2,
  Check,
  Loader2,
  Key,
  Copy,
  Code2,
  Terminal,
  Building2,
} from "lucide-react";

export function ChatbotList() {
  const [selectedChatbot, setSelectedChatbot] = useState<Chatbot | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [credentialsBot, setCredentialsBot] = useState<Chatbot | null>(null);
  const [embedBot, setEmbedBot] = useState<Chatbot | null>(null);

  const { chatbots, isLive, add, update, saveConfig, remove } = useChatbots();
  const { knowledgeBases } = useKnowledgeBases();
  const { tenants } = useTenants();

  const filteredChatbots = chatbots.filter(
    (cb) =>
      cb.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cb.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateChatbot = async (
    name: string,
    description: string,
    avatar: string,
    tenantId?: string
  ) => {
    try {
      const created = await add({ name, description, avatar, tenant_id: tenantId });
      setShowCreateModal(false);
      if (created) {
        setSelectedChatbot(created);
      }
    } catch (err) {
      console.error("Failed to create chatbot:", err);
    }
  };

  if (selectedChatbot) {
    return (
      <>
        <ChatbotBuilder
          chatbot={selectedChatbot}
          knowledgeBases={knowledgeBases}
          tenants={tenants}
          onShowCredentials={() => setCredentialsBot(selectedChatbot)}
          onSave={async (updatedChatbot, kbIds) => {
            await update(updatedChatbot.id, {
              name: updatedChatbot.name,
              description: updatedChatbot.description,
              avatar: updatedChatbot.avatar,
            });
            await saveConfig(updatedChatbot.id, updatedChatbot.config, kbIds);
            setSelectedChatbot(null);
          }}
          onDelete={async (id) => {
            await remove(id);
            setSelectedChatbot(null);
          }}
          onBack={() => setSelectedChatbot(null)}
        />
        {credentialsBot && (
          <ChatbotCredentialsModal
            chatbot={credentialsBot}
            tenants={tenants}
            onClose={() => setCredentialsBot(null)}
          />
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-background p-6 lg:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold tracking-tight text-foreground">
            Chatbot Builder & Fleet
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-1">
            Configure prompt templates, retrieval algorithms, LLMs, and multi-level caching
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:opacity-90 shadow-xs transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus size={15} />
          <span>Create New Chatbot</span>
        </button>
      </div>

      {/* Search & Filter */}
      <div className="relative max-w-md">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search chatbots by name or role..."
          className="w-full pl-9 pr-4 py-2 text-xs lg:text-sm rounded-lg border border-border bg-card text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
        />
      </div>

      {/* Chatbots Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredChatbots.map((cb) => (
          <div
            key={cb.id}
            onClick={() => setSelectedChatbot(cb)}
            className="group p-5 rounded-2xl border border-border bg-card hover:border-border/80 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-muted text-2xl shrink-0">
                    {cb.avatar}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                      {cb.name}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">Config v{cb.configVersion}</p>
                  </div>
                </div>
                <ChatbotStatusBadge status={cb.status} />
              </div>

              <p className="text-xs text-muted-foreground line-clamp-2 mb-3 leading-relaxed">
                {cb.description || "No description provided."}
              </p>

              {/* Owning Business Tenant Badge */}
              <div className="flex items-center gap-1.5 mb-3 text-[11px] font-medium text-muted-foreground bg-muted/40 px-2.5 py-1 rounded-lg w-fit border border-border/40">
                <Building2 size={12} className="text-primary" />
                <span>{tenants.find((t) => t.id === cb.tenantId)?.name || "Default Business"}</span>
              </div>

              {/* Badges and summary specs */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                  {cb.config.llmModel}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-muted text-muted-foreground uppercase">
                  {cb.config.retrievalStrategy}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                  Top-K: {cb.config.topK}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border/60 text-[11px] text-muted-foreground">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCredentialsBot(cb);
                  }}
                  className="flex items-center gap-1.5 px-2 py-1 rounded-md text-muted-foreground hover:text-primary hover:bg-muted/80 transition-colors cursor-pointer"
                  title="Get Client API Credentials"
                >
                  <Key size={12} />
                  <span>API Keys</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEmbedBot(cb);
                  }}
                  className="flex items-center gap-1.5 px-2 py-1 rounded-md text-muted-foreground hover:text-primary hover:bg-muted/80 transition-colors cursor-pointer"
                  title="Get Website Embed Snippet"
                >
                  <Code2 size={12} />
                  <span>Embed</span>
                </button>
              </div>
              <span className="flex items-center gap-1 text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                Configure <ChevronRight size={13} />
              </span>
            </div>
          </div>
        ))}

        {/* Create Card */}
        <div
          onClick={() => setShowCreateModal(true)}
          className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-muted/30 cursor-pointer transition-all min-h-[200px] text-center"
        >
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-3 text-muted-foreground">
            <Plus size={20} />
          </div>
          <span className="text-xs lg:text-sm font-semibold text-foreground">
            Create Custom Chatbot
          </span>
          <span className="text-[11px] text-muted-foreground mt-1 max-w-[200px]">
            Set up system prompt, LLM temperature, grounding, and memory
          </span>
        </div>
      </div>

      {/* Create Modal Dialog */}
      {showCreateModal && (
        <CreateChatbotModal
          tenants={tenants}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateChatbot}
        />
      )}

      {/* Credentials Modal Dialog */}
      {credentialsBot && (
        <ChatbotCredentialsModal
          chatbot={credentialsBot}
          tenants={tenants}
          onClose={() => setCredentialsBot(null)}
        />
      )}

      {/* Embed Modal Dialog */}
      {embedBot && (
        <ChatbotEmbedModal
          chatbot={embedBot}
          tenants={tenants}
          onClose={() => setEmbedBot(null)}
        />
      )}
    </div>
  );
}

function CreateChatbotModal({
  tenants,
  onClose,
  onCreate,
}: {
  tenants: any[];
  onClose: () => void;
  onCreate: (
    name: string,
    description: string,
    avatar: string,
    tenantId?: string
  ) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [avatar, setAvatar] = useState("🤖");
  const [selectedTenantId, setSelectedTenantId] = useState<string>(
    tenants[0]?.id || ""
  );
  const [loading, setLoading] = useState(false);

  const emojis = ["🤖", "🔬", "📚", "💡", "🎯", "🧠", "⚡", "💼", "🛡️", "🚀"];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || loading) return;
    setLoading(true);
    try {
      await onCreate(
        name.trim(),
        description.trim(),
        avatar,
        selectedTenantId || undefined
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5 animate-scale-in">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center">
              <Bot size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Create New Chatbot</h2>
              <p className="text-xs text-muted-foreground">Configure fleet agent identity</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Business Client Assignment */}
          {tenants.length > 0 && (
            <div>
              <label className="block font-semibold text-foreground mb-1">
                Assign to Business Client <span className="text-primary">*</span>
              </label>
              <select
                value={selectedTenantId}
                onChange={(e) => setSelectedTenantId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground font-medium outline-none focus:border-primary"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    🏢 {t.name} ({t.slug})
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-muted-foreground mt-1">
                This agent will strictly retrieve and answer from knowledge bases owned by this business.
              </p>
            </div>
          )}
          <div>
            <label className="block font-semibold text-foreground mb-1.5">Avatar Emoji</label>
            <div className="flex flex-wrap gap-2">
              {emojis.map((emoji) => (
                <button
                  type="button"
                  key={emoji}
                  onClick={() => setAvatar(emoji)}
                  className={cn(
                    "w-9 h-9 rounded-xl border flex items-center justify-center text-lg transition-all cursor-pointer",
                    avatar === emoji
                      ? "border-primary bg-primary/15 shadow-xs scale-105"
                      : "border-border hover:bg-muted/60"
                  )}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-foreground mb-1">
              Chatbot Name <span className="text-primary">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sales Intelligence Assistant"
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block font-semibold text-foreground mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Brief description of this chatbot's domain and responsibilities..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground outline-none resize-none focus:border-primary focus:ring-1 focus:ring-primary leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium rounded-xl border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || loading}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {loading && <Loader2 size={13} className="animate-spin" />}
              <span>Create & Configure</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ChatbotStatusBadge({ status }: { status: Chatbot["status"] }) {
  const config = {
    active: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200/50",
    draft: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border-amber-200/50",
    archived: "bg-muted text-muted-foreground border-border",
  };
  return (
    <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-medium border capitalize", config[status])}>
      {status}
    </span>
  );
}

// ===== Full-screen Chatbot Builder =====
function ChatbotBuilder({
  chatbot,
  knowledgeBases,
  tenants,
  onShowCredentials,
  onSave,
  onDelete,
  onBack,
}: {
  chatbot: Chatbot;
  knowledgeBases: KnowledgeBase[];
  tenants: any[];
  onShowCredentials?: () => void;
  onSave: (updated: Chatbot, kbIds: string[]) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onBack: () => void;
}) {
  const [activeTab, setActiveTab] = useState("general");
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const matchedTenant = tenants.find((t) => t.id === chatbot.tenantId);
  const tenantName = matchedTenant?.name || "Default Business Client";

  const tenantKBs = knowledgeBases.filter(
    (kb) =>
      !chatbot.tenantId ||
      kb.tenantId === chatbot.tenantId ||
      kb.tenantId === "00000000-0000-4000-a000-000000000001"
  );

  // Local form state
  const [name, setName] = useState(chatbot.name);
  const [description, setDescription] = useState(chatbot.description);
  const [avatar, setAvatar] = useState(chatbot.avatar);

  const [systemPrompt, setSystemPrompt] = useState(chatbot.config.systemPrompt);
  const [llmProvider, setLlmProvider] = useState(chatbot.config.llmProvider || "gemini");
  const [llmModel, setLlmModel] = useState(chatbot.config.llmModel || "gemini-2.0-flash-exp");
  const [llmApiKey, setLlmApiKey] = useState(chatbot.config.llmApiKey || "");
  const [temperature, setTemperature] = useState(chatbot.config.temperature);
  const [maxTokens, setMaxTokens] = useState(chatbot.config.maxTokens);

  const [embeddingProvider, setEmbeddingProvider] = useState(chatbot.config.embeddingProvider);
  const [embeddingModel, setEmbeddingModel] = useState(chatbot.config.embeddingModel);
  const [embeddingApiKey, setEmbeddingApiKey] = useState(chatbot.config.embeddingApiKey || "");

  const [retrievalStrategy, setRetrievalStrategy] = useState(chatbot.config.retrievalStrategy);
  const [topK, setTopK] = useState(chatbot.config.topK);

  const [exactCacheEnabled, setExactCacheEnabled] = useState(chatbot.config.exactCacheEnabled);
  const [semanticCacheEnabled, setSemanticCacheEnabled] = useState(chatbot.config.semanticCacheEnabled);
  const [semanticCacheThreshold, setSemanticCacheThreshold] = useState(chatbot.config.semanticCacheThreshold ?? 0.92);
  const [embeddingCacheEnabled, setEmbeddingCacheEnabled] = useState(chatbot.config.embeddingCacheEnabled);

  const [memoryStrategy, setMemoryStrategy] = useState(chatbot.config.memoryStrategy);
  const [memoryWindowSize, setMemoryWindowSize] = useState(chatbot.config.memoryWindowSize);

  const [selectedKbIds, setSelectedKbIds] = useState<string[]>(chatbot.knowledgeBaseIds || []);

  const toggleKb = (id: string) => {
    setSelectedKbIds((prev) =>
      prev.includes(id) ? prev.filter((k) => k !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updatedConfig = {
        ...chatbot.config,
        systemPrompt,
        llmProvider,
        llmModel,
        llmApiKey,
        temperature,
        maxTokens,
        embeddingProvider,
        embeddingModel,
        embeddingApiKey: embeddingApiKey || undefined,
        retrievalStrategy,
        topK,
        exactCacheEnabled,
        semanticCacheEnabled,
        semanticCacheThreshold,
        embeddingCacheEnabled,
        memoryStrategy,
        memoryWindowSize,
      };

      const updatedChatbot: Chatbot = {
        ...chatbot,
        name,
        description,
        avatar,
        config: updatedConfig,
        knowledgeBaseIds: selectedKbIds,
      };

      await onSave(updatedChatbot, selectedKbIds);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: "general", label: "General Information" },
    { id: "knowledge", label: `Grounding KBs (${selectedKbIds.length})` },
    { id: "prompt", label: "System Instructions" },
    { id: "llm", label: "LLM & Hyperparameters" },
    { id: "embedding", label: "Embedding Engine" },
    { id: "retrieval", label: "Retrieval & Reranking" },
    { id: "caching", label: "Multi-Level Caching" },
    { id: "memory", label: "Conversation Memory" },
  ];

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden animate-fade-in">
      {/* Header Bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card/60 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            title="Back to fleet"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{avatar}</span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-foreground">{name || "Untitled Agent"}</h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  v{chatbot.configVersion}
                </span>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border flex items-center gap-1">
                  <Building2 size={11} className="text-primary" />
                  {tenantName}
                </span>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-1">{description || "No description set"}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onShowCredentials}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer shadow-2xs"
            title="Export API Credentials"
          >
            <Key size={13} />
            <span>API Keys</span>
          </button>

          <button
            onClick={() => onDelete(chatbot.id)}
            className="p-2 text-xs rounded-xl border border-border text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
            title="Delete this agent"
          >
            <Trash2 size={15} />
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl text-primary-foreground transition-all shadow-xs cursor-pointer",
              savedSuccess ? "bg-emerald-600 hover:bg-emerald-700" : "bg-primary hover:opacity-90"
            )}
          >
            {savedSuccess ? <Check size={14} /> : <Save size={14} />}
            <span>{savedSuccess ? "Saved" : saving ? "Saving..." : "Save Config"}</span>
          </button>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Navigation Tabs */}
        <div className="w-56 border-r border-border bg-card/30 p-3 space-y-1 shrink-0 overflow-y-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-xl transition-all text-left cursor-pointer",
                activeTab === tab.id
                  ? "bg-primary/10 text-primary font-bold shadow-2xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <span className="truncate">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Right Form Editor Panel */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-8">
          <div className="max-w-2xl space-y-6">
            {activeTab === "general" && (
              <div className="space-y-4 animate-fade-in text-xs">
                <h3 className="text-sm font-bold text-foreground">General Metadata</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block font-medium text-foreground mb-1">Chatbot Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-foreground mb-1">Description</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground outline-none resize-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-foreground mb-1.5">Avatar Emoji</label>
                    <div className="flex gap-2">
                      {["🤖", "🔬", "📚", "💡", "🎯", "🧠", "⚡", "💼", "🛡️", "🚀"].map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setAvatar(emoji)}
                          className={cn(
                            "w-9 h-9 rounded-lg border flex items-center justify-center text-lg transition-all cursor-pointer",
                            avatar === emoji
                              ? "border-primary bg-primary/10 shadow-2xs"
                              : "border-border hover:bg-muted"
                          )}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "knowledge" && (
              <div className="space-y-4 animate-fade-in text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Grounding Knowledge Bases</h3>
                    <p className="text-muted-foreground text-[11px]">
                      Select document collections for this bot. Retrieval is strictly isolated to this business's attached collections.
                    </p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-medium flex items-center gap-1">
                    <Building2 size={11} />
                    {tenantName}
                  </span>
                </div>

                {tenantKBs.length === 0 ? (
                  <div className="p-8 text-center rounded-xl border border-dashed border-border text-muted-foreground">
                    No knowledge bases found for {tenantName}. Go to Data Library / KBs tab to create one for this business.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {tenantKBs.map((kb: KnowledgeBase) => (
                      <label
                        key={kb.id}
                        className={cn(
                          "flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all",
                          selectedKbIds.includes(kb.id)
                            ? "border-primary bg-primary/5 shadow-2xs"
                            : "border-border hover:bg-muted/40"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={selectedKbIds.includes(kb.id)}
                          onChange={() => toggleKb(kb.id)}
                          className="rounded border-border accent-primary"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-foreground text-xs">{kb.name}</span>
                            <span className="text-[10px] text-muted-foreground font-mono">ID: {kb.id}</span>
                          </div>
                          <span className="block text-[11px] text-muted-foreground mt-0.5">
                            {kb.documentCount} documents · {kb.totalChunks} chunks · {kb.chunkingStrategy}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "prompt" && (
              <div className="space-y-4 animate-fade-in text-xs">
                <h3 className="text-sm font-bold text-foreground">System Prompt Template</h3>
                <textarea
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  rows={8}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground font-mono text-xs outline-none resize-none focus:border-primary leading-relaxed"
                  placeholder="You are an enterprise AI assistant..."
                />
                <p className="text-[11px] text-muted-foreground">
                  Variables injected at runtime: <code className="bg-muted px-1.5 py-0.5 rounded font-mono">{"{{context}}"}</code>, <code className="bg-muted px-1.5 py-0.5 rounded font-mono">{"{{conversation_history}}"}</code>
                </p>
              </div>
            )}

            {activeTab === "llm" && (
              <div className="space-y-4 animate-fade-in text-xs">
                <h3 className="text-sm font-bold text-foreground">LLM Provider & Settings</h3>

                {/* Provider + Model Row */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-foreground mb-1">Provider</label>
                    <select
                      value={llmProvider}
                      onChange={(e) => {
                        setLlmProvider(e.target.value);
                        // Auto-populate a sensible default model when provider changes
                        const defaults: Record<string, string> = {
                          gemini: "gemini-3.6-flash",
                          openai: "gpt-4o-mini",
                          anthropic: "claude-3-5-sonnet-20241022",
                          openrouter: "openai/gpt-4o-mini",
                          ollama: "llama3.2",
                          mock: "mock/mock-model",
                        };
                        if (defaults[e.target.value]) setLlmModel(defaults[e.target.value]);
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-card outline-none"
                    >
                      <option value="mock">🧪 Mock Provider (Local Testing)</option>
                      <option value="gemini">🌟 Google Gemini (Direct API)</option>
                      <option value="openai">🤖 OpenAI</option>
                      <option value="anthropic">🧠 Anthropic Claude</option>
                      <option value="openrouter">🔀 OpenRouter (Multi-Model)</option>
                      <option value="ollama">🏠 Local Ollama</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-foreground mb-1">Model</label>
                    <input
                      type="text"
                      value={llmModel}
                      onChange={(e) => setLlmModel(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-card outline-none font-mono"
                      placeholder="e.g. gemini-3.6-flash"
                    />
                  </div>
                </div>

                {/* Model Quick-select presets */}
                {llmProvider === "gemini" && (
                  <div>
                    <label className="block font-medium text-foreground mb-1.5">Quick Model Presets</label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: "gemini-3.6-flash", label: "3.6 Flash (Fastest)" },
                        { id: "gemini-2.5-flash", label: "2.5 Flash" },
                        { id: "gemini-2.0-flash", label: "2.0 Flash" },
                        { id: "gemini-1.5-flash", label: "1.5 Flash" },
                        { id: "gemini-1.5-pro", label: "1.5 Pro" },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setLlmModel(m.id)}
                          className={cn(
                            "px-2.5 py-1 rounded-lg border text-[11px] font-mono transition-all cursor-pointer",
                            llmModel === m.id
                              ? "border-primary bg-primary/10 text-primary font-semibold"
                              : "border-border bg-muted/40 hover:bg-muted text-muted-foreground"
                          )}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {llmProvider === "openrouter" && (
                  <div>
                    <label className="block font-medium text-foreground mb-1.5">Quick Model Presets</label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: "openai/gpt-4o-mini", label: "GPT-4o Mini" },
                        { id: "openai/gpt-4o", label: "GPT-4o" },
                        { id: "anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet" },
                        { id: "google/gemini-2.0-flash", label: "Gemini 2.0 Flash" },
                        { id: "deepseek/deepseek-r1", label: "DeepSeek R1" },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setLlmModel(m.id)}
                          className={cn(
                            "px-2.5 py-1 rounded-lg border text-[11px] font-mono transition-all cursor-pointer",
                            llmModel === m.id
                              ? "border-primary bg-primary/10 text-primary font-semibold"
                              : "border-border bg-muted/40 hover:bg-muted text-muted-foreground"
                          )}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* API Key — shown for all direct providers except mock/openrouter */}
                {llmProvider !== "mock" && llmProvider !== "ollama" && (
                  <div>
                    <label className="block font-medium text-foreground mb-1">
                      {llmProvider === "gemini" ? "Google API Key" :
                       llmProvider === "openai" ? "OpenAI API Key" :
                       llmProvider === "anthropic" ? "Anthropic API Key" :
                       "Provider API Key"}
                      <span className="ml-2 text-[10px] text-muted-foreground font-normal">
                        (stored encrypted in DB · overrides global .env key)
                      </span>
                    </label>
                    <input
                      type="password"
                      value={llmApiKey}
                      onChange={(e) => setLlmApiKey(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-card outline-none font-mono text-[11px] focus:border-primary"
                      placeholder={
                        llmProvider === "gemini" ? "AIza..." :
                        llmProvider === "openai" ? "sk-proj-..." :
                        llmProvider === "anthropic" ? "sk-ant-..." :
                        "sk-or-v1-..."
                      }
                    />
                    {llmProvider === "gemini" && (
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Get your free API key at{" "}
                        <a
                          href="https://aistudio.google.com/apikey"
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary underline"
                        >
                          aistudio.google.com/apikey
                        </a>
                      </p>
                    )}
                  </div>
                )}

                {/* Temperature + Max Tokens */}
                <div>
                  <div className="flex justify-between font-medium mb-1">
                    <span>Temperature</span>
                    <span className="font-mono text-muted-foreground">{temperature}</span>
                  </div>
                  <input
                    type="range"
                    value={temperature}
                    onChange={(e) => setTemperature(parseFloat(e.target.value))}
                    min={0}
                    max={1}
                    step={0.05}
                    className="w-full accent-primary"
                  />
                </div>
                <div>
                  <label className="block font-medium text-foreground mb-1">Max Output Tokens</label>
                  <input
                    type="number"
                    value={maxTokens}
                    onChange={(e) => setMaxTokens(parseInt(e.target.value) || 1024)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-card outline-none font-mono"
                  />
                </div>
              </div>
            )}

            {activeTab === "embedding" && (
              <div className="space-y-5 animate-fade-in text-xs">
                <div>
                  <h3 className="text-sm font-bold text-foreground">Embedding Engine</h3>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Controls how text is vectorised for semantic search and the L2/L3 cache layers.
                  </p>
                </div>

                {/* Provider + Model Row */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-foreground mb-1">Provider</label>
                    <select
                      value={embeddingProvider}
                      onChange={(e) => {
                        setEmbeddingProvider(e.target.value);
                        const defaults: Record<string, string> = {
                          gemini: "gemini-embedding-001",
                          openai: "text-embedding-3-small",
                          bgem3: "BAAI/bge-m3",
                          stub: "stub",
                        };
                        if (defaults[e.target.value]) setEmbeddingModel(defaults[e.target.value]);
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-card outline-none"
                    >
                      <option value="gemini">🌟 Google Gemini (gemini-embedding-001, 768d)</option>
                      <option value="openai">🤖 OpenAI (text-embedding-3-small, 1536d)</option>
                      <option value="bgem3">📦 BGE-M3 (FastEmbed local, 1024d)</option>
                      <option value="stub">🧪 Stub / Zero-vector (Testing only)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-foreground mb-1">Model ID</label>
                    <input
                      type="text"
                      value={embeddingModel}
                      onChange={(e) => setEmbeddingModel(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-card outline-none font-mono"
                      placeholder="e.g. gemini-embedding-001"
                    />
                  </div>
                </div>

                {/* Gemini model presets */}
                {embeddingProvider === "gemini" && (
                  <div>
                    <label className="block font-medium text-foreground mb-1.5">Gemini Embedding Presets</label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: "gemini-embedding-001", label: "gemini-embedding-001 (768d · recommended)" },
                        { id: "gemini-embedding-2", label: "gemini-embedding-2 (768d · new)" },
                        { id: "text-embedding-004", label: "text-embedding-004 (768d · legacy)" },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setEmbeddingModel(m.id)}
                          className={cn(
                            "px-2.5 py-1 rounded-lg border text-[11px] font-mono transition-all cursor-pointer",
                            embeddingModel === m.id
                              ? "border-primary bg-primary/10 text-primary font-semibold"
                              : "border-border bg-muted/40 hover:bg-muted text-muted-foreground"
                          )}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1.5">
                      Uses the same Google API Key configured in the LLM tab — no extra credential needed.
                    </p>
                  </div>
                )}

                {/* OpenAI model presets */}
                {embeddingProvider === "openai" && (
                  <div>
                    <label className="block font-medium text-foreground mb-1.5">OpenAI Embedding Presets</label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: "text-embedding-3-small", label: "3-small (1536d)" },
                        { id: "text-embedding-3-large", label: "3-large (3072d)" },
                        { id: "text-embedding-ada-002", label: "ada-002 (1536d · legacy)" },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setEmbeddingModel(m.id)}
                          className={cn(
                            "px-2.5 py-1 rounded-lg border text-[11px] font-mono transition-all cursor-pointer",
                            embeddingModel === m.id
                              ? "border-primary bg-primary/10 text-primary font-semibold"
                              : "border-border bg-muted/40 hover:bg-muted text-muted-foreground"
                          )}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Dimension info card */}
                <div className="p-3.5 rounded-xl border border-border bg-muted/30">
                  <div className="font-semibold text-foreground mb-1">Vector Dimension</div>
                  <div className="font-mono text-primary text-sm">
                    {embeddingProvider === "gemini" ? "768" :
                     embeddingProvider === "openai" && embeddingModel === "text-embedding-3-large" ? "3072" :
                     embeddingProvider === "openai" ? "1536" :
                     embeddingProvider === "bgem3" ? "1024" : "0 (stub)"}
                    <span className="text-muted-foreground text-[11px] font-normal ml-2">
                      dimensions — changing this will auto-recreate the Qdrant collection
                    </span>
                  </div>
                </div>

                {/* Embedding API Key */}
                {embeddingProvider !== "stub" && embeddingProvider !== "bgem3" && (
                  <div>
                    <label className="block font-medium text-foreground mb-1">
                      {embeddingProvider === "gemini" ? "Google API Key" : "OpenAI API Key"}
                      <span className="ml-2 text-[10px] text-muted-foreground font-normal">
                        (stored encrypted in DB)
                      </span>
                    </label>
                    <input
                      type="password"
                      value={embeddingApiKey}
                      onChange={(e) => setEmbeddingApiKey(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-card outline-none font-mono text-[11px] focus:border-primary"
                      placeholder={
                        embeddingProvider === "gemini"
                          ? "Leave empty to reuse the LLM tab key (AIza...)"
                          : "sk-proj-..."
                      }
                    />
                    {embeddingProvider === "gemini" && (
                      <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
                        💡 If left empty, the Google API Key from the <strong>LLM tab</strong> is automatically used — no need to enter it twice.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}


            {activeTab === "retrieval" && (
              <div className="space-y-4 animate-fade-in text-xs">
                <h3 className="text-sm font-bold text-foreground">Retrieval & Fusion</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block font-medium text-foreground mb-1">Strategy</label>
                    <select
                      value={retrievalStrategy}
                      onChange={(e) => setRetrievalStrategy(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-card outline-none"
                    >
                      <option value="hybrid">Hybrid (Vector + BM25 with RRF)</option>
                      <option value="vector">Vector Only (Cosine Similarity)</option>
                      <option value="keyword">Keyword Only (PostgreSQL Full-Text)</option>
                    </select>
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Top-K Chunks</span>
                      <span className="font-mono text-muted-foreground">{topK}</span>
                    </div>
                    <input
                      type="range"
                      value={topK}
                      onChange={(e) => setTopK(parseInt(e.target.value))}
                      min={1}
                      max={20}
                      className="w-full accent-primary"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "caching" && (
              <div className="space-y-4 animate-fade-in text-xs">
                <h3 className="text-sm font-bold text-foreground">Multi-Level Cache Policies</h3>
                <div className="space-y-3">
                  {/* L1 */}
                  <label className="flex items-center justify-between p-4 rounded-xl border border-border bg-card cursor-pointer">
                    <div>
                      <div className="font-semibold">Level 1: Exact Response Cache (Redis)</div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Zero LLM/vector calls on identical normalized queries (TTL: 3600s)</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={exactCacheEnabled}
                      onChange={(e) => setExactCacheEnabled(e.target.checked)}
                      className="accent-primary w-4 h-4"
                    />
                  </label>

                  {/* L2 */}
                  <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <div className="font-semibold">Level 2: Semantic Cache (Qdrant)</div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">Returns cached responses for semantically equivalent queries based on cosine similarity</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={semanticCacheEnabled}
                        onChange={(e) => setSemanticCacheEnabled(e.target.checked)}
                        className="accent-primary w-4 h-4"
                      />
                    </label>
                    {/* Threshold slider — always visible so user can tune before enabling */}
                    <div className={semanticCacheEnabled ? "" : "opacity-50 pointer-events-none"}>
                      <div className="flex justify-between font-medium mb-1.5">
                        <span className="text-muted-foreground">Cosine Similarity Threshold</span>
                        <span className="font-mono text-primary">{semanticCacheThreshold.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        value={semanticCacheThreshold}
                        onChange={(e) => setSemanticCacheThreshold(parseFloat(e.target.value))}
                        min={0.70}
                        max={0.99}
                        step={0.01}
                        className="w-full accent-primary"
                      />
                      <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                        <span>0.70 — More hits (looser match)</span>
                        <span>0.99 — Fewer hits (strict match)</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1.5">
                        Lower = more cache hits but risks returning slightly different answers. 0.85–0.92 is a good balance for production.
                      </p>
                    </div>
                  </div>

                  {/* L3 */}
                  <label className="flex items-center justify-between p-4 rounded-xl border border-border bg-card cursor-pointer">
                    <div>
                      <div className="font-semibold">Level 3: Embedding Cache (Redis)</div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Caches computed query embeddings in Redis to avoid re-embedding identical text</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={embeddingCacheEnabled}
                      onChange={(e) => setEmbeddingCacheEnabled(e.target.checked)}
                      className="accent-primary w-4 h-4"
                    />
                  </label>
                </div>
              </div>
            )}

            {activeTab === "memory" && (
              <div className="space-y-4 animate-fade-in text-xs">
                <h3 className="text-sm font-bold text-foreground">Conversation Memory</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block font-medium text-foreground mb-1">Strategy</label>
                    <select
                      value={memoryStrategy}
                      onChange={(e) => setMemoryStrategy(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-card outline-none"
                    >
                      <option value="short-term">Sliding Window (Recent N Messages)</option>
                      <option value="none">Stateless (No memory)</option>
                    </select>
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Window Size (Turns)</span>
                      <span className="font-mono text-muted-foreground">{memoryWindowSize}</span>
                    </div>
                    <input
                      type="range"
                      value={memoryWindowSize}
                      onChange={(e) => setMemoryWindowSize(parseInt(e.target.value))}
                      min={2}
                      max={30}
                      step={2}
                      className="w-full accent-primary"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ChatbotCredentialsModal({
  chatbot,
  tenants,
  onClose,
}: {
  chatbot: Chatbot;
  tenants: any[];
  onClose: () => void;
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [codeTab, setCodeTab] = useState<"curl" | "js" | "python">("curl");

  const baseUrl = "http://127.0.0.1:8000/api/v1";
  const matchedTenant = tenants.find((t) => t.id === chatbot.tenantId) || tenants[0];
  const tenantId = matchedTenant?.id || chatbot.tenantId || "00000000-0000-4000-a000-000000000001";
  const clientApiKey = matchedTenant?.apiKey || "pf_live_secret_key";
  const tenantName = matchedTenant?.name || "Business Account";

  const copyToClipboard = (text: string, keyName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(keyName);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const curlSnippet = `# 1. Create Session
curl -X POST ${baseUrl}/conversations \\
  -H "Authorization: Bearer ${clientApiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"chatbot_id": "${chatbot.id}", "title": "Client Session"}'

# 2. Stream Response (SSE)
curl -N -X POST ${baseUrl}/chat \\
  -H "Authorization: Bearer ${clientApiKey}" \\
  -H "Content-Type: application/json" \\
  -H "Accept: text/event-stream" \\
  -d '{"conversationId": "<CONVERSATION_ID>", "message": "Hello!", "stream": true}'`;

  const jsSnippet = `const API_BASE = "${baseUrl}";
const CHATBOT_ID = "${chatbot.id}";
const API_KEY = "${clientApiKey}";

// 1. Create Session
const sessionRes = await fetch(\`\${API_BASE}/conversations\`, {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${API_KEY}\`,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ chatbot_id: CHATBOT_ID, title: "Website User" })
});
const { id: conversationId } = await sessionRes.json();

// 2. Stream Answer
const chatRes = await fetch(\`\${API_BASE}/chat\`, {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${API_KEY}\`,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    conversationId,
    message: "What are your services?",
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
CHATBOT_ID = "${chatbot.id}"
API_KEY = "${clientApiKey}"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

# 1. Create session
conv = requests.post(f"{API_BASE}/conversations", headers=headers, json={
    "chatbot_id": CHATBOT_ID,
    "title": "Customer Support"
}).json()
conversation_id = conv["id"]

# 2. Ask chatbot
response = requests.post(f"{API_BASE}/chat", headers=headers, json={
    "conversationId": conversation_id,
    "message": "Explain your capabilities.",
    "stream": False
}).json()

print("AI Response:", response["content"])`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
      <div className="w-full max-w-xl rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5 animate-scale-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{chatbot.avatar}</span>
            <div>
              <h2 className="text-base font-bold text-foreground">{chatbot.name} — Client Credentials</h2>
              <p className="text-xs text-muted-foreground">Everything needed to connect external websites & platforms</p>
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
          {/* Chatbot ID */}
          <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
            <div className="flex justify-between font-semibold">
              <span className="text-foreground">Assigned Chatbot ID</span>
              <span className="text-[10px] text-muted-foreground">Unique Agent UUID</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={chatbot.id}
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-border bg-background font-mono text-[11px] text-foreground outline-none select-all"
              />
              <button
                onClick={() => copyToClipboard(chatbot.id, "botId")}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer text-xs"
              >
                {copiedKey === "botId" ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                <span>{copiedKey === "botId" ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          {/* Base URL */}
          <div className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1">
            <div className="flex justify-between font-semibold">
              <span className="text-foreground">Base API URL</span>
              <span className="text-[10px] text-muted-foreground">Gateway Endpoint</span>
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
              <span className="text-foreground">Client API Key (Bearer Token)</span>
              <span className="text-[10px] text-emerald-600 font-medium">Active</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={clientApiKey}
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-border bg-background font-mono text-[11px] text-foreground outline-none select-all"
              />
              <button
                onClick={() => copyToClipboard(clientApiKey, "key")}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer text-xs"
              >
                {copiedKey === "key" ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                <span>{copiedKey === "key" ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          {/* Code Snippet */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-foreground">Integration Code Snippet</span>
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

            <div className="relative rounded-xl border border-border bg-muted/50 p-3 font-mono text-[10px] overflow-x-auto">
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
                <span>{copiedKey === "code" ? "Copied" : "Copy Code"}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-border">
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

function ChatbotEmbedModal({
  chatbot,
  tenants,
  onClose,
}: {
  chatbot: any;
  tenants: any[];
  onClose: () => void;
}) {
  const [position, setPosition] = useState<"bottom-right" | "bottom-left">("bottom-right");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [copied, setCopied] = useState(false);

  const tenant = tenants.find((t) => t.id === chatbot.tenantId) || tenants[0];
  const tenantId = tenant?.id || chatbot.tenantId || "default";
  const clientApiKey = tenant?.apiKey || "pf_live_default_dev_key";
  const chatHost = "http://localhost:5175";

  const embedSnippet = `<!-- PARS FORTUNA — Live Chatbot Widget -->
<script
  src="${chatHost}/embed.js"
  data-chatbot-id="${chatbot.id}"
  data-tenant-id="${tenantId}"
  data-api-key="${clientApiKey}"
  data-position="${position}"
  data-theme="${theme}"
  data-title="Chat with ${chatbot.name}"
  defer>
</script>`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(embedSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <Code2 size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Website Embed Snippet</h3>
              <p className="text-[11px] text-muted-foreground">{chatbot.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        {/* Options */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium text-foreground mb-1">Screen Position</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setPosition("bottom-right")}
                className={cn(
                  "py-1.5 px-2 rounded-lg border text-center transition-all cursor-pointer font-medium text-[11px]",
                  position === "bottom-right"
                    ? "border-primary bg-primary/15 text-primary font-semibold"
                    : "border-border hover:bg-muted text-muted-foreground"
                )}
              >
                Bottom Right
              </button>
              <button
                type="button"
                onClick={() => setPosition("bottom-left")}
                className={cn(
                  "py-1.5 px-2 rounded-lg border text-center transition-all cursor-pointer font-medium text-[11px]",
                  position === "bottom-left"
                    ? "border-primary bg-primary/15 text-primary font-semibold"
                    : "border-border hover:bg-muted text-muted-foreground"
                )}
              >
                Bottom Left
              </button>
            </div>
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1">Theme</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={cn(
                  "py-1.5 px-2 rounded-lg border text-center transition-all cursor-pointer font-medium text-[11px]",
                  theme === "dark"
                    ? "border-primary bg-primary/15 text-primary font-semibold"
                    : "border-border hover:bg-muted text-muted-foreground"
                )}
              >
                Dark (Neon)
              </button>
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={cn(
                  "py-1.5 px-2 rounded-lg border text-center transition-all cursor-pointer font-medium text-[11px]",
                  theme === "light"
                    ? "border-primary bg-primary/15 text-primary font-semibold"
                    : "border-border hover:bg-muted text-muted-foreground"
                )}
              >
                Light
              </button>
            </div>
          </div>
        </div>

        {/* Code Snippet Box */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-foreground">HTML Snippet</span>
            <span className="text-[10px] text-muted-foreground font-mono">Paste before &lt;/body&gt;</span>
          </div>
          <div className="relative rounded-xl border border-border bg-muted/50 p-3 font-mono text-[10px] overflow-x-auto">
            <pre className="text-foreground whitespace-pre select-all leading-relaxed">{embedSnippet}</pre>
            <button
              onClick={copyToClipboard}
              className="absolute top-2 right-2 flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border border-border bg-card hover:bg-muted text-foreground transition-all cursor-pointer shadow-xs"
            >
              {copied ? (
                <>
                  <Check size={12} className="text-emerald-500" />
                  <span className="text-emerald-500">Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={12} />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-border">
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
