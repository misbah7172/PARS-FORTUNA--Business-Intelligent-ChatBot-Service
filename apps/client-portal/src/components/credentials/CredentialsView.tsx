import React, { useState } from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient, Chatbot } from "@/types";
import {
  KeyRound,
  Copy,
  Check,
  Eye,
  EyeOff,
  Code2,
  Terminal,
  FileCode,
  ShieldCheck,
  Sparkles,
  RefreshCw,
} from "lucide-react";

export function CredentialsView({
  activeTenant,
  chatbots,
}: {
  activeTenant: BusinessClient;
  chatbots: Chatbot[];
}) {
  const [showKey, setShowKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeLang, setActiveLang] = useState<"js" | "react" | "python" | "curl">("js");

  const assignedBot = chatbots[0];
  const baseUrl = "http://127.0.0.1:8000/api/v1";

  const copyToClipboard = (text: string, keyName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(keyName);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const jsSnippet = `const API_BASE = "${baseUrl}";
const CHATBOT_ID = "${assignedBot?.id || "<YOUR_CHATBOT_ID>"}";
const API_KEY = "${activeTenant.apiKey}";

// 1. Create a user chat session
async function startSession() {
  const res = await fetch(\`\${API_BASE}/conversations\`, {
    method: "POST",
    headers: {
      "Authorization": \`Bearer \${API_KEY}\`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ chatbot_id: CHATBOT_ID, title: "Website Visitor" })
  });
  const data = await res.json();
  return data.id; // conversationId
}

// 2. Stream real-time answer
async function askAI(conversationId, question, onToken) {
  const res = await fetch(\`\${API_BASE}/chat\`, {
    method: "POST",
    headers: {
      "Authorization": \`Bearer \${API_KEY}\`,
      "Content-Type": "application/json",
      "Accept": "text/event-stream"
    },
    body: JSON.stringify({ conversationId, message: question, stream: true })
  });

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        try {
          const payload = JSON.parse(line.slice(6));
          if (payload.delta) onToken(payload.delta);
        } catch (_) {}
      }
    }
  }
}`;

  const reactSnippet = `import { useState } from "react";

export function useChatbotAI() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const sendMessage = async (userPrompt) => {
    setLoading(true);
    setMessages(prev => [...prev, { role: "user", text: userPrompt }]);
    
    // Auto-stream response from PARS FORTUNA
    const res = await fetch("${baseUrl}/chat", {
      method: "POST",
      headers: {
        "Authorization": "Bearer ${activeTenant.apiKey}",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        chatbot_id: "${assignedBot?.id || "<YOUR_CHATBOT_ID>"}",
        message: userPrompt,
        stream: false
      })
    });
    
    const data = await res.json();
    setMessages(prev => [...prev, { role: "assistant", text: data.content, citations: data.citations }]);
    setLoading(false);
  };

  return { messages, sendMessage, loading };
}`;

  const pythonSnippet = `import requests

API_BASE = "${baseUrl}"
CHATBOT_ID = "${assignedBot?.id || "<YOUR_CHATBOT_ID>"}"
API_KEY = "${activeTenant.apiKey}"

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

# 1. Create session
session = requests.post(f"{API_BASE}/conversations", headers=headers, json={
    "chatbot_id": CHATBOT_ID,
    "title": "Customer Inquiry"
}).json()
conversation_id = session["id"]

# 2. Get answer grounded on Knowledge Base
response = requests.post(f"{API_BASE}/chat", headers=headers, json={
    "conversationId": conversation_id,
    "message": "What are your refund policies?",
    "stream": False
}).json()

print("AI Response:", response["content"])
print("Document Citations:", response.get("citations"))`;

  const curlSnippet = `# 1. Create Chat Session
curl -X POST ${baseUrl}/conversations \\
  -H "Authorization: Bearer ${activeTenant.apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"chatbot_id": "${assignedBot?.id || "<YOUR_CHATBOT_ID>"}", "title": "Customer Session"}'

# 2. Real-time Token Streaming (SSE)
curl -N -X POST ${baseUrl}/chat \\
  -H "Authorization: Bearer ${activeTenant.apiKey}" \\
  -H "Content-Type: application/json" \\
  -H "Accept: text/event-stream" \\
  -d '{"conversationId": "<CONVERSATION_ID>", "message": "Hello!", "stream": true}'`;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl lg:text-2xl font-extrabold text-white">
            API Credentials & SDK Integration Kit
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
            LIVE REST / SSE
          </span>
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Use these credentials to embed your grounded chatbot service into websites, mobile apps, Slack, or internal backends.
        </p>
      </div>

      {/* 3 Core Keys Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* API Key */}
        <div className="p-5 rounded-3xl border border-emerald-500/30 bg-slate-900/90 space-y-3 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <KeyRound size={15} className="text-emerald-400" />
              <span>Client Bearer API Key</span>
            </span>
            <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-semibold">
              ACTIVE
            </span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type={showKey ? "text" : "password"}
              readOnly
              value={activeTenant.apiKey}
              className="flex-1 px-3 py-2 text-xs font-mono rounded-xl bg-slate-950 border border-border/80 text-emerald-400 select-all outline-none"
            />
            <button
              onClick={() => setShowKey(!showKey)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
              title="Toggle reveal"
            >
              {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            <button
              onClick={() => copyToClipboard(activeTenant.apiKey, "key")}
              className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-colors cursor-pointer"
              title="Copy API Key"
            >
              {copiedKey === "key" ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <p className="text-[10px] text-slate-400">Keep this key secret. Scoped strictly to your tenant partition.</p>
        </div>

        {/* Tenant ID */}
        <div className="p-5 rounded-3xl border border-border/80 bg-slate-900/90 space-y-3 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-emerald-400" />
              <span>Tenant Partition ID</span>
            </span>
            <span className="text-[9px] font-mono text-slate-500">UUID</span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={activeTenant.id}
              className="flex-1 px-3 py-2 text-xs font-mono rounded-xl bg-slate-950 border border-border/80 text-slate-300 select-all outline-none"
            />
            <button
              onClick={() => copyToClipboard(activeTenant.id, "tenantId")}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition-colors cursor-pointer"
              title="Copy Tenant ID"
            >
              {copiedKey === "tenantId" ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            </button>
          </div>
          <p className="text-[10px] text-slate-400">Unique cryptographic database partition identifier.</p>
        </div>

        {/* Assigned Chatbot ID */}
        <div className="p-5 rounded-3xl border border-border/80 bg-slate-900/90 space-y-3 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Code2 size={15} className="text-emerald-400" />
              <span>Assigned Chatbot ID</span>
            </span>
            <span className="text-[9px] font-mono text-emerald-400 font-semibold">{assignedBot?.name || "Bot"}</span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={assignedBot?.id || ""}
              className="flex-1 px-3 py-2 text-xs font-mono rounded-xl bg-slate-950 border border-border/80 text-slate-300 select-all outline-none"
            />
            <button
              onClick={() => copyToClipboard(assignedBot?.id || "", "botId")}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition-colors cursor-pointer"
              title="Copy Chatbot ID"
            >
              {copiedKey === "botId" ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            </button>
          </div>
          <p className="text-[10px] text-slate-400">Pass this ID to route requests to your configured persona.</p>
        </div>
      </div>

      {/* Code Snippet Box */}
      <div className="rounded-3xl border border-border/80 bg-slate-900/90 overflow-hidden shadow-2xl space-y-0">
        {/* Tab Switcher */}
        <div className="px-6 py-4 border-b border-border/70 bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800">
            {[
              { id: "js", label: "JavaScript / Node" },
              { id: "react", label: "React Hook" },
              { id: "python", label: "Python SDK" },
              { id: "curl", label: "cURL" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveLang(tab.id as any)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  activeLang === tab.id
                    ? "bg-emerald-500 text-slate-950 shadow-xs"
                    : "text-slate-400 hover:text-white"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              const code =
                activeLang === "js"
                  ? jsSnippet
                  : activeLang === "react"
                  ? reactSnippet
                  : activeLang === "python"
                  ? pythonSnippet
                  : curlSnippet;
              copyToClipboard(code, "snippet");
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            {copiedKey === "snippet" ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
            <span>{copiedKey === "snippet" ? "Snippet Copied!" : "Copy Code"}</span>
          </button>
        </div>

        {/* Code Content */}
        <div className="p-6 bg-slate-950 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
          <pre>
            <code>
              {activeLang === "js" && jsSnippet}
              {activeLang === "react" && reactSnippet}
              {activeLang === "python" && pythonSnippet}
              {activeLang === "curl" && curlSnippet}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
}
