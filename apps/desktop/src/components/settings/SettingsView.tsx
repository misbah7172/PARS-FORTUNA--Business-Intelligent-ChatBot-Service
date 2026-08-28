import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/appStore";
import { useChatbots, useTenants } from "@/hooks/useApi";
import {
  Settings,
  Globe,
  Key,
  Cpu,
  Layers,
  HardDrive,
  Database,
  Wrench,
  CheckCircle2,
  XCircle,
  Loader2,
  Sun,
  Moon,
  Monitor,
  Eye,
  EyeOff,
  Save,
  Copy,
  Check,
  Code2,
  Bot,
  Terminal,
  ExternalLink,
  Building2,
} from "lucide-react";

export function SettingsView() {
  const [activeTab, setActiveTab] = useState("credentials");

  const tabs = [
    { id: "credentials", label: "Client Integration & Keys", icon: <Key size={15} /> },
    { id: "general", label: "General & Appearance", icon: <Settings size={15} /> },
    { id: "connection", label: "API Connection", icon: <Globe size={15} /> },
    { id: "llm", label: "LLM Provider Keys", icon: <Cpu size={15} /> },
    { id: "embedding", label: "Embedding Engine", icon: <Layers size={15} /> },
    { id: "storage", label: "Object Storage (MinIO/S3)", icon: <HardDrive size={15} /> },
    { id: "cache", label: "Redis State & Caches", icon: <Database size={15} /> },
  ];

  return (
    <div className="flex h-full overflow-hidden bg-background">
      {/* Settings Navigation Sidebar */}
      <div className="w-64 border-r border-border bg-sidebar/40 p-4 space-y-1 shrink-0 overflow-y-auto">
        <div className="px-2 pb-2">
          <h2 className="text-xs font-bold text-foreground">Preferences</h2>
          <p className="text-[10px] text-muted-foreground">Manage your desktop, cloud, and client API keys</p>
        </div>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-2.5 w-full px-3 py-2 text-xs rounded-xl font-medium transition-colors text-left cursor-pointer",
              activeTab === tab.id
                ? "bg-card border border-border text-foreground font-semibold shadow-2xs"
                : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
            )}
          >
            <span className={cn(activeTab === tab.id ? "text-primary" : "text-muted-foreground")}>
              {tab.icon}
            </span>
            <span className="truncate">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Settings Content */}
      <div className="flex-1 overflow-y-auto p-6 lg:p-8">
        <div className="max-w-2xl space-y-6">
          {activeTab === "credentials" && <ClientCredentialsSettings />}
          {activeTab === "general" && <GeneralSettings />}
          {activeTab === "connection" && <ConnectionSettings />}
          {activeTab === "llm" && <LLMProviderSettings />}
          {activeTab === "embedding" && <EmbeddingSettings />}
          {activeTab === "storage" && <StorageSettings />}
          {activeTab === "cache" && <CacheSettings />}
        </div>
      </div>
    </div>
  );
}

function GeneralSettings() {
  const { theme, setTheme } = useAppStore();

  return (
    <div className="space-y-5 animate-fade-in text-xs">
      <div>
        <h3 className="text-sm font-bold text-foreground">Appearance & Desktop Shell</h3>
        <p className="text-muted-foreground text-[11px]">Customize desktop theme and interface</p>
      </div>

      <div className="p-5 rounded-2xl border border-border bg-card shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-semibold text-foreground">Color Theme</span>
            <p className="text-[11px] text-muted-foreground">Select interface color palette</p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-muted border border-border">
            {[
              { id: "light" as const, label: "Light", icon: <Sun size={13} /> },
              { id: "dark" as const, label: "Dark", icon: <Moon size={13} /> },
              { id: "system" as const, label: "System", icon: <Monitor size={13} /> },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTheme(t.id)}
                className={cn(
                  "flex items-center gap-1 px-2.5 py-1 text-xs rounded-md font-medium transition-colors",
                  theme === t.id
                    ? "bg-card text-foreground shadow-2xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ConnectionSettings() {
  const [status, setStatus] = useState<"connected" | "checking">("connected");

  return (
    <div className="space-y-5 animate-fade-in text-xs">
      <div>
        <h3 className="text-sm font-bold text-foreground">FastAPI Backend Connection</h3>
        <p className="text-muted-foreground text-[11px]">Configure URL endpoint and verify connectivity</p>
      </div>

      <div className="p-5 rounded-2xl border border-border bg-card shadow-2xs space-y-4">
        <div className="space-y-1.5">
          <label className="font-semibold text-foreground">API Server URL</label>
          <div className="flex gap-2">
            <input
              type="text"
              defaultValue="http://localhost:8000"
              className="flex-1 px-3 py-2 text-xs rounded-lg border border-border bg-background font-mono text-foreground outline-none"
            />
            <button
              onClick={() => {
                setStatus("checking");
                setTimeout(() => setStatus("connected"), 800);
              }}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-border bg-card hover:bg-muted transition-colors"
            >
              {status === "checking" ? <Loader2 size={13} className="animate-spin" /> : "Test Ping"}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50">
          <CheckCircle2 size={15} />
          <span className="font-medium text-[11px]">FastAPI v1 Gateway Online (200 OK)</span>
        </div>
      </div>
    </div>
  );
}

function LLMProviderSettings() {
  return (
    <div className="space-y-5 animate-fade-in text-xs">
      <div>
        <h3 className="text-sm font-bold text-foreground">LLM Provider Credentials</h3>
        <p className="text-muted-foreground text-[11px]">Secure API keys stored locally in desktop vault</p>
      </div>

      <div className="space-y-3">
        <KeyInputCard name="OpenAI API Key" defaultValue="sk-proj-****...****7f3A" isConfigured />
        <KeyInputCard name="Anthropic API Key" defaultValue="" isConfigured={false} />
        <KeyInputCard name="Google Gemini API Key" defaultValue="AIza****...****Nw" isConfigured />
      </div>
    </div>
  );
}

function KeyInputCard({ name, defaultValue, isConfigured }: { name: string; defaultValue: string; isConfigured: boolean }) {
  const [show, setShow] = useState(false);

  return (
    <div className="p-4 rounded-xl border border-border bg-card shadow-2xs space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-foreground text-xs">{name}</span>
        {isConfigured ? (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 font-medium">Configured</span>
        ) : (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">Not set</span>
        )}
      </div>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          defaultValue={defaultValue}
          placeholder={`Enter your ${name}`}
          className="w-full pl-3 pr-8 py-2 rounded-lg border border-border bg-background font-mono text-xs text-foreground outline-none"
        />
        <button
          onClick={() => setShow(!show)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        >
          {show ? <EyeOff size={13} /> : <Eye size={13} />}
        </button>
      </div>
    </div>
  );
}

function EmbeddingSettings() {
  return (
    <div className="space-y-5 animate-fade-in text-xs">
      <div>
        <h3 className="text-sm font-bold text-foreground">Embedding Service</h3>
        <p className="text-muted-foreground text-[11px]">Local BGE-M3 model status and parameters</p>
      </div>
      <div className="p-5 rounded-2xl border border-border bg-card shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-foreground">Local BGE-M3 Inference</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 font-medium">Active (CPU/GPU)</span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="p-2.5 rounded-lg bg-muted/60">
            <span className="text-muted-foreground">Vector Dimensions</span>
            <div className="font-mono font-bold mt-0.5">1024</div>
          </div>
          <div className="p-2.5 rounded-lg bg-muted/60">
            <span className="text-muted-foreground">Max Sequence Length</span>
            <div className="font-mono font-bold mt-0.5">8192 tokens</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StorageSettings() {
  return (
    <div className="space-y-5 animate-fade-in text-xs">
      <div>
        <h3 className="text-sm font-bold text-foreground">Object Storage</h3>
        <p className="text-muted-foreground text-[11px]">S3-compatible raw document storage configuration</p>
      </div>
      <div className="p-5 rounded-2xl border border-border bg-card shadow-2xs space-y-3">
        <div>
          <label className="block font-semibold mb-1">MinIO / S3 Endpoint</label>
          <input type="text" defaultValue="http://localhost:9000" className="w-full px-3 py-2 rounded-lg border border-border bg-background font-mono outline-none" />
        </div>
      </div>
    </div>
  );
}

function CacheSettings() {
  return (
    <div className="space-y-5 animate-fade-in text-xs">
      <div>
        <h3 className="text-sm font-bold text-foreground">Redis Cache & State</h3>
        <p className="text-muted-foreground text-[11px]">Fast in-memory cache and distributed queues</p>
      </div>
      <div className="p-5 rounded-2xl border border-border bg-card shadow-2xs space-y-3">
        <div>
          <label className="block font-semibold mb-1">Redis URI</label>
          <input type="text" defaultValue="redis://localhost:6379" className="w-full px-3 py-2 rounded-lg border border-border bg-background font-mono outline-none" />
        </div>
      </div>
    </div>
  );
}

function ClientCredentialsSettings() {
  const { chatbots } = useChatbots();
  const { tenants } = useTenants();
  const [selectedTenantId, setSelectedTenantId] = useState<string>(tenants[0]?.id || "");
  const [selectedBotId, setSelectedBotId] = useState<string>(chatbots[0]?.id || "");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [codeTab, setCodeTab] = useState<"curl" | "js" | "python">("curl");

  const baseUrl = "http://127.0.0.1:8000/api/v1";

  const activeTenant = tenants.find((t) => t.id === selectedTenantId) || tenants[0];
  const tenantId = activeTenant?.id || "00000000-0000-4000-a000-000000000001";
  const clientApiKey = activeTenant?.apiKey || "pf_live_default_9a8b7c6d5e4f3a2b1c0d8e7f6a5b4c3d";
  const tenantName = activeTenant?.name || "Default Business Workspace";

  const activeBot = chatbots.find((b) => b.id === selectedBotId) || chatbots[0];
  const activeBotId = activeBot?.id || "847f767d-79ff-43f2-b279-7e79991f4f42";

  const copyToClipboard = (text: string, keyName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(keyName);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const curlSnippet = `# 1. Create User Session
curl -X POST ${baseUrl}/conversations \\
  -H "Authorization: Bearer ${clientApiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"chatbot_id": "${activeBotId}", "title": "Client App Session"}'

# 2. Stream AI Response (SSE)
curl -N -X POST ${baseUrl}/chat \\
  -H "Authorization: Bearer ${clientApiKey}" \\
  -H "Content-Type: application/json" \\
  -H "Accept: text/event-stream" \\
  -d '{"conversationId": "<CONVERSATION_ID>", "message": "Hello!", "stream": true}'`;

  const jsSnippet = `const API_BASE = "${baseUrl}";
const CHATBOT_ID = "${activeBotId}";
const API_KEY = "${clientApiKey}";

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

// 2. Stream Chat Response in Real-time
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
CHATBOT_ID = "${activeBotId}"
API_KEY = "${clientApiKey}"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

# 1. Create conversation session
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
    <div className="space-y-6 animate-fade-in text-xs">
      <div>
        <h3 className="text-sm font-bold text-foreground">Client Integration & API Credentials</h3>
        <p className="text-muted-foreground text-[11px]">
          Select a business client account to view their isolated credentials and generated integration code.
        </p>
      </div>

      {/* Primary Credentials Grid */}
      <div className="grid grid-cols-1 gap-3">
        {/* Business Client Selector */}
        {tenants.length > 0 && (
          <div className="p-4 rounded-xl border-2 border-primary/20 bg-primary/5 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-foreground text-xs">
                <Building2 size={14} className="text-primary" />
                <span>Target Business Client Account</span>
              </div>
              <span className="text-[10px] text-primary font-semibold">
                {tenants.length} Accounts Registered
              </span>
            </div>
            <select
              value={selectedTenantId || activeTenant?.id}
              onChange={(e) => setSelectedTenantId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card font-semibold text-foreground outline-none text-xs"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  🏢 {t.name} ({t.slug}) — ID: {t.id}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Base API URL */}
        <div className="p-4 rounded-xl border border-border bg-card shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground text-xs">1. Base API URL</span>
            <span className="text-[10px] text-muted-foreground">REST & SSE Gateway (Shared)</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={baseUrl}
              className="flex-1 px-3 py-2 rounded-lg border border-border bg-background font-mono text-xs text-foreground outline-none select-all"
            />
            <button
              onClick={() => copyToClipboard(baseUrl, "url")}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
            >
              {copiedKey === "url" ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
              <span>{copiedKey === "url" ? "Copied" : "Copy"}</span>
            </button>
          </div>
        </div>

        {/* Client API Key */}
        <div className="p-4 rounded-xl border border-border bg-card shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground text-xs">
              2. Client API Key (Unique to {tenantName})
            </span>
            <span className="text-[10px] text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full font-medium">
              Active Key
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={clientApiKey}
              className="flex-1 px-3 py-2 rounded-lg border border-border bg-background font-mono text-xs text-foreground outline-none select-all"
            />
            <button
              onClick={() => copyToClipboard(clientApiKey, "key")}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
            >
              {copiedKey === "key" ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
              <span>{copiedKey === "key" ? "Copied" : "Copy"}</span>
            </button>
          </div>
        </div>

        {/* Tenant ID */}
        <div className="p-4 rounded-xl border border-border bg-card shadow-2xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground text-xs">
              3. Tenant Identifier (Unique Database Partition)
            </span>
            <span className="text-[10px] text-muted-foreground">Data Isolation UUID</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={tenantId}
              className="flex-1 px-3 py-2 rounded-lg border border-border bg-background font-mono text-xs text-foreground outline-none select-all"
            />
            <button
              onClick={() => copyToClipboard(tenantId, "tenant")}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
            >
              {copiedKey === "tenant" ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
              <span>{copiedKey === "tenant" ? "Copied" : "Copy"}</span>
            </button>
          </div>
        </div>

        {/* Assigned Chatbot Selection */}
        <div className="p-4 rounded-xl border border-border bg-card shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground text-xs">4. Assigned Chatbot Agent</span>
            <span className="text-[10px] text-muted-foreground">{chatbots.length} Active Fleet Bots</span>
          </div>
          <select
            value={selectedBotId || activeBotId}
            onChange={(e) => setSelectedBotId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border bg-background font-medium text-foreground outline-none"
          >
            {chatbots.map((b) => (
              <option key={b.id} value={b.id}>
                {b.avatar} {b.name} (ID: {b.id})
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              readOnly
              value={activeBotId}
              className="flex-1 px-3 py-2 rounded-lg border border-border bg-background font-mono text-xs text-foreground outline-none select-all"
            />
            <button
              onClick={() => copyToClipboard(activeBotId, "botId")}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
            >
              {copiedKey === "botId" ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
              <span>{copiedKey === "botId" ? "Copied" : "Copy Chatbot ID"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Ready-to-Send Code Snippet Box */}
      <div className="p-5 rounded-2xl border border-border bg-card shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code2 size={15} className="text-primary" />
            <span className="font-semibold text-foreground text-xs">Client Integration Code Snippet</span>
          </div>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-muted border border-border">
            {(["curl", "js", "python"] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => setCodeTab(lang)}
                className={cn(
                  "px-2.5 py-1 text-[11px] font-medium rounded-md uppercase transition-colors cursor-pointer",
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

        <div className="relative rounded-xl border border-border bg-muted/40 p-3.5 font-mono text-[11px] overflow-x-auto">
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
            className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2.5 py-1 text-[10px] font-medium rounded-md border border-border bg-card hover:bg-muted text-foreground transition-colors cursor-pointer"
          >
            {copiedKey === "code" ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
            <span>{copiedKey === "code" ? "Copied" : "Copy Code"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
