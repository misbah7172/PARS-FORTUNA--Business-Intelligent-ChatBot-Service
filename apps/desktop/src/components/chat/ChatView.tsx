import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/appStore";
import {
  useChatbots,
  useConversations,
  useChat,
  useSupportThreads,
  useSupportMessages,
  useTenants,
} from "@/hooks/useApi";
import {
  Send,
  Plus,
  Search,
  MoreHorizontal,
  Copy,
  RefreshCw,
  ChevronDown,
  FileText,
  Clock,
  Zap,
  Trash2,
  Bot,
  Sparkles,
  Paperclip,
  Check,
  Loader2,
  Headphones,
  Building2,
  LifeBuoy,
  MessageSquare,
  AlertCircle,
  CheckCircle2,
  Shield,
  User,
  Key,
  ExternalLink,
  ChevronRight,
} from "lucide-react";
import type { Message, Citation, SupportThread, SupportMessage } from "@/types";

export function ChatView() {
  const [activeTab, setActiveTab] = useState<"support" | "sandbox">("support");

  const { threads } = useSupportThreads();
  const openThreadsCount = threads.filter((t) => t.status === "open").length;

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background">
      {/* Top Header Mode Switcher */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-card/60 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center p-1 rounded-xl bg-muted border border-border">
            <button
              onClick={() => setActiveTab("support")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                activeTab === "support"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Headphones size={14} className={activeTab === "support" ? "text-primary" : ""} />
              <span>Client Support Inquiries</span>
              {openThreadsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-primary text-primary-foreground font-mono">
                  {openThreadsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("sandbox")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                activeTab === "sandbox"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Bot size={14} className={activeTab === "sandbox" ? "text-primary" : ""} />
              <span>AI Agent Sandbox</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {activeTab === "support" ? (
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live Client Support Desk</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5">
              <Sparkles size={13} className="text-primary" />
              <span>Interactive RAG Engine Tester</span>
            </span>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden">
        {activeTab === "support" ? <ClientSupportDesk /> : <ChatbotSandbox />}
      </div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 1. Client Support Desk (Real-time communications)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function ClientSupportDesk() {
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "resolved">("all");
  const [replyText, setReplyText] = useState("");

  const { threads, loading: threadsLoading, refresh: refreshThreads, resolveThread } = useSupportThreads();
  const { messages, loading: msgsLoading, sendMessage } = useSupportMessages(selectedThreadId);
  const { tenants } = useTenants();

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-select first thread if none selected
  useEffect(() => {
    if (!selectedThreadId && threads.length > 0) {
      setSelectedThreadId(threads[0].id);
    }
  }, [selectedThreadId, threads]);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const filteredThreads = threads.filter((t) => {
    const matchesSearch =
      t.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.tenantName && t.tenantName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.lastMessage && t.lastMessage.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === "all" ? true : t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const activeThread = threads.find((t) => t.id === selectedThreadId);
  const activeTenant = tenants.find((tn) => tn.id === activeThread?.tenantId);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedThreadId) return;
    const text = replyText.trim();
    setReplyText("");
    await sendMessage(text, "admin", "PARS FORTUNA Team");
    refreshThreads();
  };

  const handleToggleResolve = async () => {
    if (!activeThread) return;
    const nextStatus = activeThread.status === "resolved" ? "open" : "resolved";
    await resolveThread(activeThread.id, nextStatus);
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left Inquiries Sidebar */}
      <div className="w-80 lg:w-96 border-r border-border bg-sidebar/40 flex flex-col h-full shrink-0">
        {/* Search & Filter */}
        <div className="p-3 border-b border-border space-y-2">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search inquiries or clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-7 pr-3 py-1.5 text-xs rounded-lg border border-border bg-card text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-1">
            {(["all", "open", "resolved"] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={cn(
                  "px-2.5 py-1 text-[11px] rounded-md capitalize font-medium transition-colors cursor-pointer",
                  statusFilter === st
                    ? "bg-primary/15 text-primary border border-primary/30"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Threads List */}
        <div className="flex-1 overflow-y-auto divide-y divide-border/60">
          {threadsLoading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground text-xs">
              <Loader2 size={16} className="animate-spin mr-2" />
              Loading inquiries...
            </div>
          ) : filteredThreads.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground text-xs p-4">
              <Headphones size={28} className="opacity-30 mb-2" />
              <span>No client support inquiries found</span>
            </div>
          ) : (
            filteredThreads.map((t) => {
              const isSelected = t.id === selectedThreadId;
              return (
                <div
                  key={t.id}
                  onClick={() => setSelectedThreadId(t.id)}
                  className={cn(
                    "p-3.5 transition-all cursor-pointer space-y-1 text-left relative",
                    isSelected
                      ? "bg-primary/10 border-l-2 border-primary"
                      : "hover:bg-muted/40"
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground truncate">
                      <Building2 size={12} className="text-primary shrink-0" />
                      {t.tenantName || "Business Client"}
                    </span>
                    <span
                      className={cn(
                        "text-[9px] font-medium px-1.5 py-0.2 rounded uppercase",
                        t.status === "open"
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {t.status}
                    </span>
                  </div>

                  <h4 className="text-xs font-semibold text-foreground line-clamp-1">
                    {t.subject}
                  </h4>

                  <p className="text-[11px] text-muted-foreground line-clamp-1">
                    {t.lastMessage || "No messages yet"}
                  </p>

                  <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1">
                    <span className="capitalize font-mono text-[9px] px-1 rounded bg-muted">
                      {t.category}
                    </span>
                    <span>{new Date(t.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Center Chat Message Thread */}
      <div className="flex-1 flex flex-col h-full bg-background overflow-hidden">
        {activeThread ? (
          <>
            {/* Thread Header */}
            <div className="px-6 py-3.5 border-b border-border bg-card/40 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                  <Building2 size={16} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-foreground">{activeThread.subject}</h3>
                    <span className="text-[10px] font-mono px-2 py-0.2 rounded-full bg-primary/10 text-primary border border-primary/20">
                      🏢 {activeThread.tenantName || "Client"}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground capitalize">
                    Category: {activeThread.category} · Priority: {activeThread.priority}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleResolve}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer shadow-2xs",
                    activeThread.status === "resolved"
                      ? "border-border bg-card hover:bg-muted text-foreground"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                  )}
                >
                  <CheckCircle2 size={13} />
                  <span>{activeThread.status === "resolved" ? "Reopen Inquiry" : "Mark as Resolved"}</span>
                </button>
              </div>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {msgsLoading ? (
                <div className="flex items-center justify-center py-16 text-muted-foreground text-xs">
                  <Loader2 size={16} className="animate-spin mr-2" />
                  Loading conversation...
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground text-xs">
                  <MessageSquare size={32} className="opacity-30 mb-2" />
                  <span>No messages in this inquiry thread yet.</span>
                </div>
              ) : (
                messages.map((m) => {
                  const isAdmin = m.senderType === "admin";
                  return (
                    <div
                      key={m.id}
                      className={cn(
                        "flex flex-col max-w-[80%]",
                        isAdmin ? "ml-auto items-end" : "mr-auto items-start"
                      )}
                    >
                      <div className="flex items-center gap-1.5 mb-1 text-[10px] text-muted-foreground">
                        {isAdmin ? (
                          <>
                            <Shield size={11} className="text-primary" />
                            <span className="font-semibold text-primary">PARS FORTUNA Team</span>
                          </>
                        ) : (
                          <>
                            <User size={11} />
                            <span className="font-semibold text-foreground">{m.senderName || "Client"}</span>
                          </>
                        )}
                        <span>· {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>

                      <div
                        className={cn(
                          "p-3.5 rounded-2xl text-xs leading-relaxed shadow-2xs whitespace-pre-wrap",
                          isAdmin
                            ? "bg-primary text-primary-foreground rounded-br-xs font-normal"
                            : "bg-card border border-border text-foreground rounded-bl-xs"
                        )}
                      >
                        {m.content}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Reply Composer */}
            <form onSubmit={handleSendReply} className="p-4 border-t border-border bg-card/60 flex items-center gap-2">
              <input
                type="text"
                placeholder={`Reply to ${activeThread.tenantName || "client"}...`}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="flex-1 px-4 py-2.5 text-xs rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={!replyText.trim()}
                className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity shadow-xs disabled:opacity-50 cursor-pointer"
              >
                <Send size={13} />
                <span>Send Reply</span>
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground text-xs">
            <Headphones size={36} className="opacity-30 mb-2" />
            <span>Select an inquiry from the left to view and respond</span>
          </div>
        )}
      </div>

      {/* Right Client Info Card */}
      {activeTenant && (
        <div className="w-72 border-l border-border bg-sidebar/30 p-4 space-y-4 hidden xl:block shrink-0 text-xs overflow-y-auto">
          <div className="flex items-center gap-2 font-bold text-foreground pb-2 border-b border-border">
            <Building2 size={15} className="text-primary" />
            <span>Business Account Info</span>
          </div>

          <div className="space-y-3">
            <div>
              <span className="text-[10px] text-muted-foreground block">Company Name</span>
              <span className="font-semibold text-foreground">{activeTenant.name}</span>
            </div>

            <div>
              <span className="text-[10px] text-muted-foreground block">Slug / Identifier</span>
              <span className="font-mono text-muted-foreground">{activeTenant.slug}</span>
            </div>

            <div>
              <span className="text-[10px] text-muted-foreground block">Subscription Tier</span>
              <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                {activeTenant.subscriptionTier || "Pro"} Plan
              </span>
            </div>

            <div>
              <span className="text-[10px] text-muted-foreground block">Contact Email</span>
              <span className="text-foreground">{activeTenant.contactEmail || "—"}</span>
            </div>

            <div>
              <span className="text-[10px] text-muted-foreground block">Client API Key</span>
              <span className="font-mono text-[10px] text-muted-foreground block truncate">
                {activeTenant.apiKey}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 2. AI Agent Sandbox (Internal fleet testing)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function ChatbotSandbox() {
  const {
    activeChatbotId,
    setActiveChatbotId,
    activeConversationId,
    setActiveConversationId,
  } = useAppStore();
  const [inputValue, setInputValue] = useState("");
  const [showCitations, setShowCitations] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { chatbots } = useChatbots();
  const { conversations, add: addConversation, remove: removeConversation } = useConversations(activeChatbotId);
  const { messages, streaming, sendMessage } = useChat(activeConversationId);

  useEffect(() => {
    if (!activeChatbotId && chatbots.length > 0) {
      setActiveChatbotId(chatbots[0].id);
    }
  }, [activeChatbotId, chatbots, setActiveChatbotId]);

  useEffect(() => {
    if (!activeConversationId && conversations.length > 0) {
      setActiveConversationId(conversations[0].id);
    }
  }, [activeConversationId, conversations, setActiveConversationId]);

  const activeChatbot = chatbots.find((c) => c.id === activeChatbotId);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleNewConversation = async () => {
    if (!activeChatbot?.id) return;
    const conv = await addConversation(activeChatbot.id, "New Test Session");
    if (conv?.id) {
      setActiveConversationId(conv.id);
    }
  };

  const handleSend = async () => {
    const text = inputValue.trim();
    if (!text || streaming) return;
    setInputValue("");

    let convId = activeConversationId;
    if (!convId && activeChatbot?.id) {
      const title = text.length > 30 ? text.slice(0, 30) + "..." : text;
      const newConv = await addConversation(activeChatbot.id, title);
      if (newConv?.id) {
        convId = newConv.id;
        setActiveConversationId(newConv.id);
      }
    }

    if (convId) {
      await sendMessage(text, true);
    }
  };

  return (
    <div className="flex h-full overflow-hidden bg-background">
      {/* Left Conversations Sidebar */}
      <div className="w-72 lg:w-80 border-r border-border bg-sidebar/40 flex flex-col h-full shrink-0">
        {/* Active Chatbot Selector */}
        <div className="p-3.5 border-b border-border">
          <select
            value={activeChatbotId || ""}
            onChange={(e) => setActiveChatbotId(e.target.value)}
            className="w-full p-2 rounded-xl border border-border bg-card text-foreground font-semibold text-xs outline-none"
          >
            {chatbots.map((cb) => (
              <option key={cb.id} value={cb.id}>
                {cb.avatar} {cb.name}
              </option>
            ))}
          </select>
        </div>

        {/* New Session Button */}
        <div className="p-3">
          <button
            onClick={handleNewConversation}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:opacity-90 transition-opacity shadow-xs cursor-pointer"
          >
            <Plus size={14} />
            <span>New Sandbox Session</span>
          </button>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {conversations.map((conv) => {
            const isSelected = conv.id === activeConversationId;
            return (
              <div
                key={conv.id}
                onClick={() => setActiveConversationId(conv.id)}
                className={cn(
                  "flex items-center justify-between p-2.5 rounded-xl text-xs transition-colors cursor-pointer",
                  isSelected
                    ? "bg-primary/10 text-primary font-bold shadow-2xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <span className="truncate">{conv.title}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeConversation(conv.id);
                  }}
                  className="p-1 rounded hover:text-red-500 opacity-0 hover:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Sandbox Chat Panel */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center text-muted-foreground text-xs">
              <Bot size={36} className="opacity-30 mb-2" />
              <span>Type a message below to test retrieval from attached knowledge bases.</span>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "flex flex-col max-w-[80%]",
                  m.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
                )}
              >
                <div
                  className={cn(
                    "p-3.5 rounded-2xl text-xs leading-relaxed shadow-2xs",
                    m.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-xs"
                      : "bg-card border border-border text-foreground rounded-bl-xs"
                  )}
                >
                  {m.content}
                </div>

                {m.citations && m.citations.length > 0 && (
                  <div className="mt-2 text-[10px] text-muted-foreground space-y-1">
                    <span className="font-semibold text-primary">Citations:</span>
                    {m.citations.map((c, i) => (
                      <div key={i} className="p-1.5 rounded bg-muted/60 border border-border/50 text-[10px]">
                        📄 {c.documentName} (score: {c.score || c.relevanceScore || "0.95"})
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-border bg-card/60 flex items-center gap-2">
          <input
            type="text"
            placeholder="Ask anything..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            className="flex-1 px-4 py-2.5 text-xs rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary"
          />
          <button
            onClick={handleSend}
            disabled={!inputValue.trim() || streaming}
            className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {streaming ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
            <span>Send</span>
          </button>
        </div>
      </div>
    </div>
  );
}
