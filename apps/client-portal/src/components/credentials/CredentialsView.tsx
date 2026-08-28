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
  ShieldCheck,
  Zap,
  Globe,
  ArrowUpRight,
  Boxes,
} from "lucide-react";

export function CredentialsView({
  activeTenant,
  chatbots,
}: {
  activeTenant: BusinessClient;
  chatbots: Chatbot[];
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [activeLang, setActiveLang] = useState<"js" | "react" | "python" | "curl">("js");

  const assignedBot = chatbots[0];
  const baseUrl = "http://127.0.0.1:8000/api/v1";

  const copyToClipboard = (text: string, keyName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(keyName);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const jsSnippet = `import { ParsFortunaClient } from "@pars-fortuna/sdk";

// Initialize the client with your isolated tenant credentials
const client = new ParsFortunaClient({
  apiKey: "${activeTenant.apiKey}",
  tenantId: "${activeTenant.id}",
});

// 1. Create or resume customer conversation session
const session = await client.conversations.create({
  chatbotId: "${assignedBot?.id || "<YOUR_CHATBOT_ID>"}",
  metadata: { userId: "cust_9841" }
});

// 2. Stream AI responses in real-time
await client.chat.stream({
  conversationId: session.id,
  message: "Can you summarize our service agreement terms?",
  onToken: (token) => {
    process.stdout.write(token);
  },
  onComplete: (response) => {
    console.log("\\nGrounding Citations:", response.citations);
  }
});`;

  const reactSnippet = `import { useParsFortuna } from "@pars-fortuna/react";

export function CustomerSupportWidget() {
  const { messages, sendMessage, isStreaming } = useParsFortuna({
    apiKey: "${activeTenant.apiKey}",
    chatbotId: "${assignedBot?.id || "<YOUR_CHATBOT_ID>"}",
  });

  return (
    <div className="chat-container">
      {messages.map((m, i) => (
        <div key={i} className={m.role}>
          <p>{m.content}</p>
          {m.citations && <span className="citation-badge">📄 {m.citations.length} Sources</span>}
        </div>
      ))}
      <button onClick={() => sendMessage("What are your business hours?")} disabled={isStreaming}>
        Ask AI
      </button>
    </div>
  );
}`;

  const pythonSnippet = `from pars_fortuna import FortunaClient

# Initialize enterprise client
client = FortunaClient(
    api_key="${activeTenant.apiKey}",
    tenant_id="${activeTenant.id}"
)

# Start grounded streaming response
for chunk in client.chat.stream(
    chatbot_id="${assignedBot?.id || "<YOUR_CHATBOT_ID>"}",
    message="What is the data retention policy?"
):
    print(chunk.delta, end="", flush=True)`;

  const curlSnippet = `# 1. Create a Conversation Session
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
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fade-in font-sans">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl lg:text-2xl font-extrabold text-white">
            API Credentials &amp; SDK Integration Kit
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#12141c] text-[#ccff00] border border-white/10 font-semibold uppercase">
            REST / SSE GATEWAY
          </span>
        </div>
        <p className="text-xs text-zinc-400 mt-1">
          Use these credentials to embed your grounded chatbot service into websites, mobile apps, or internal backends.
        </p>
      </div>

      {/* 3 Core Keys Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
        {/* API Key */}
        <div className="p-5 rounded-2xl border border-white/10 bg-[#090a0f] space-y-3 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <KeyRound size={15} className="text-[#ccff00]" />
              <span>Bearer Auth Key</span>
            </span>
            <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-[#ccff00]/10 text-[#ccff00] font-semibold">
              ACTIVE
            </span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type={showKey ? "text" : "password"}
              readOnly
              value={activeTenant.apiKey}
              className="flex-1 px-3 py-2 text-xs font-mono rounded-lg bg-[#050608] border border-white/10 text-[#ccff00] select-all outline-none"
            />
            <button
              onClick={() => setShowKey(!showKey)}
              className="p-2 rounded-lg bg-[#12141c] hover:bg-[#181b24] text-zinc-400 hover:text-white transition-colors cursor-pointer"
              title="Toggle reveal"
            >
              {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            <button
              onClick={() => copyToClipboard(activeTenant.apiKey, "key")}
              className="p-2 rounded-lg bg-[#ccff00] hover:bg-[#d9ff33] text-[#050608] font-bold transition-colors cursor-pointer shadow-[0_0_10px_rgba(204,255,0,0.2)]"
              title="Copy API Key"
            >
              {copiedKey === "key" ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <p className="text-[10px] text-zinc-500">Keep this key secret. Scoped strictly to your tenant partition.</p>
        </div>

        {/* Tenant ID */}
        <div className="p-5 rounded-2xl border border-white/10 bg-[#090a0f] space-y-3 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-[#ccff00]" />
              <span>Tenant Partition ID</span>
            </span>
            <span className="text-[9px] font-mono text-zinc-500">UUID</span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={activeTenant.id}
              className="flex-1 px-3 py-2 text-xs font-mono rounded-lg bg-[#050608] border border-white/10 text-zinc-300 select-all outline-none"
            />
            <button
              onClick={() => copyToClipboard(activeTenant.id, "tenantId")}
              className="p-2 rounded-lg bg-[#12141c] hover:bg-[#181b24] text-white font-bold transition-colors cursor-pointer"
              title="Copy Tenant ID"
            >
              {copiedKey === "tenantId" ? <Check size={14} className="text-[#ccff00]" /> : <Copy size={14} />}
            </button>
          </div>
          <p className="text-[10px] text-zinc-500">Unique cryptographic database partition identifier.</p>
        </div>

        {/* Assigned Chatbot ID */}
        <div className="p-5 rounded-2xl border border-white/10 bg-[#090a0f] space-y-3 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Code2 size={15} className="text-[#ccff00]" />
              <span>Assigned Chatbot ID</span>
            </span>
            <span className="text-[9px] font-mono text-[#ccff00] font-semibold">{assignedBot?.name || "Bot"}</span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={assignedBot?.id || ""}
              className="flex-1 px-3 py-2 text-xs font-mono rounded-lg bg-[#050608] border border-white/10 text-zinc-300 select-all outline-none"
            />
            <button
              onClick={() => copyToClipboard(assignedBot?.id || "", "botId")}
              className="p-2 rounded-lg bg-[#12141c] hover:bg-[#181b24] text-white font-bold transition-colors cursor-pointer"
              title="Copy Chatbot ID"
            >
              {copiedKey === "botId" ? <Check size={14} className="text-[#ccff00]" /> : <Copy size={14} />}
            </button>
          </div>
          <p className="text-[10px] text-zinc-500">Pass this ID to route requests to your configured persona.</p>
        </div>
      </div>

      {/* Code Snippet Box */}
      <div className="rounded-2xl border border-white/10 bg-[#090a0f] overflow-hidden shadow-2xl space-y-0 font-mono">
        {/* Tab Switcher */}
        <div className="px-6 py-4 border-b border-white/10 bg-[#050608] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-[#090a0f] border border-white/10">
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
                  "px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer",
                  activeLang === tab.id
                    ? "bg-[#ccff00] text-[#050608] shadow-xs font-bold"
                    : "text-zinc-400 hover:text-white"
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
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#090a0f] hover:bg-[#12141c] border border-white/10 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            {copiedKey === "snippet" ? <Check size={13} className="text-[#ccff00]" /> : <Copy size={13} />}
            <span>{copiedKey === "snippet" ? "Snippet Copied!" : "Copy Code"}</span>
          </button>
        </div>

        {/* Code Content */}
        <div className="p-6 bg-[#050608] text-xs font-mono text-zinc-200 overflow-x-auto leading-relaxed">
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
