import React, { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient, SupportThread, SupportMessage } from "@/types";
import {
  listSupportThreads,
  createSupportThread,
  getSupportMessages,
  sendSupportMessage,
} from "@/lib/api";
import {
  Headphones,
  Plus,
  Send,
  Shield,
  User,
  MessageSquare,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";

export function SupportView({
  activeTenant,
}: {
  activeTenant: BusinessClient;
}) {
  const [threads, setThreads] = useState<SupportThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [msgsLoading, setMsgsLoading] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [showNewModal, setShowNewModal] = useState(false);

  // New ticket state
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<"technical" | "billing" | "integration" | "general">("technical");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");
  const [initialMessage, setInitialMessage] = useState("");
  const [creating, setCreating] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadThreads = async () => {
    try {
      setLoading(true);
      const data = await listSupportThreads(activeTenant.id);
      setThreads(data);
      if (data.length > 0 && !selectedThreadId) {
        setSelectedThreadId(data[0].id);
      }
    } catch (err) {
      console.error("Failed to load threads:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadThreads();
  }, [activeTenant.id]);

  const loadMessages = async (threadId: string) => {
    try {
      setMsgsLoading(true);
      const data = await getSupportMessages(threadId);
      setMessages(data);
    } catch (err) {
      console.error("Failed to load messages:", err);
    } finally {
      setMsgsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedThreadId) {
      loadMessages(selectedThreadId);
    } else {
      setMessages([]);
    }
  }, [selectedThreadId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedThreadId) return;
    const text = replyText.trim();
    setReplyText("");

    const newMsg: SupportMessage = {
      id: crypto.randomUUID(),
      threadId: selectedThreadId,
      senderType: "client",
      senderName: activeTenant.name,
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, newMsg]);

    try {
      await sendSupportMessage(selectedThreadId, {
        sender_type: "client",
        sender_name: activeTenant.name,
        content: text,
      });
      await loadThreads();
    } catch (err) {
      console.error("Failed to send message:", err);
    }
  };

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !initialMessage.trim()) return;
    setCreating(true);
    try {
      const created = await createSupportThread({
        tenant_id: activeTenant.id,
        subject: subject.trim(),
        category,
        priority,
        initial_message: initialMessage.trim(),
        sender_name: activeTenant.name,
      });
      setShowNewModal(false);
      setSubject("");
      setInitialMessage("");
      await loadThreads();
      if (created?.id) setSelectedThreadId(created.id);
    } catch (err) {
      console.error("Failed to create ticket:", err);
    } finally {
      setCreating(false);
    }
  };

  const activeThread = threads.find((t) => t.id === selectedThreadId);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl lg:text-2xl font-extrabold text-white">
              PARS FORTUNA Support & Direct Line
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
              ENGINEERING HOTLINE
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Direct real-time channel with the PARS FORTUNA engineering and solutions team. Inquiries are instantly visible in the platform command center.
          </p>
        </div>

        <button
          onClick={() => setShowNewModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all shadow-md cursor-pointer"
        >
          <Plus size={15} />
          <span>New Support Inquiry</span>
        </button>
      </div>

      {/* Main Support Desk Box */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl border border-border/80 bg-slate-900/80 overflow-hidden shadow-2xl h-[650px]">
        {/* Left 4 Cols: Threads List */}
        <div className="lg:col-span-4 border-r border-border/70 bg-slate-950/40 flex flex-col h-full">
          <div className="p-4 border-b border-border/70 flex items-center justify-between">
            <span className="text-xs font-bold text-white">Inquiry History</span>
            <span className="text-[10px] font-mono text-emerald-400">{threads.length} Tickets</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border/60">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-slate-500 text-xs">
                <Loader2 size={16} className="animate-spin mr-2 text-emerald-400" />
                Loading inquiries...
              </div>
            ) : threads.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center text-slate-500 text-xs p-4">
                <Headphones size={32} className="opacity-30 mb-2" />
                <span>No support tickets opened yet. Click "New Support Inquiry" to reach the PARS FORTUNA team.</span>
              </div>
            ) : (
              threads.map((t) => {
                const isSelected = t.id === selectedThreadId;
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedThreadId(t.id)}
                    className={cn(
                      "p-4 transition-all cursor-pointer space-y-1.5 text-left text-xs",
                      isSelected
                        ? "bg-emerald-500/10 border-l-2 border-emerald-500"
                        : "hover:bg-slate-800/40"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white truncate max-w-[180px]">
                        {t.subject}
                      </span>
                      <span
                        className={cn(
                          "text-[9px] font-mono px-1.5 py-0.2 rounded uppercase",
                          t.status === "open"
                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                            : "bg-slate-800 text-slate-400"
                        )}
                      >
                        {t.status}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-400 line-clamp-1">
                      {t.lastMessage || "No messages yet"}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5 font-mono">
                      <span className="capitalize">{t.category}</span>
                      <span>{new Date(t.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right 8 Cols: Live Chat Area */}
        <div className="lg:col-span-8 flex flex-col h-full bg-slate-900/50">
          {activeThread ? (
            <>
              {/* Header */}
              <div className="px-6 py-4 border-b border-border/70 bg-slate-950/60 flex items-center justify-between shrink-0">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{activeThread.subject}</h3>
                    <span className="text-[10px] font-mono px-2 py-0.2 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 capitalize">
                      {activeThread.category}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    Priority: <strong className="uppercase text-slate-300">{activeThread.priority}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>PARS FORTUNA Desk Connected</span>
                </div>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
                {msgsLoading ? (
                  <div className="flex items-center justify-center py-16 text-slate-500">
                    <Loader2 size={16} className="animate-spin mr-2 text-emerald-400" />
                    Loading messages...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center text-slate-500">
                    <MessageSquare size={32} className="opacity-30 mb-2" />
                    <span>No messages in this inquiry thread yet.</span>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isClient = m.senderType === "client";
                    return (
                      <div
                        key={m.id}
                        className={cn(
                          "flex flex-col max-w-[80%]",
                          isClient ? "ml-auto items-end" : "mr-auto items-start"
                        )}
                      >
                        <div className="flex items-center gap-1.5 mb-1 text-[10px] text-slate-400">
                          {isClient ? (
                            <>
                              <span className="font-semibold text-slate-200">{m.senderName || "You"}</span>
                            </>
                          ) : (
                            <>
                              <Shield size={11} className="text-emerald-400" />
                              <span className="font-bold text-emerald-400">PARS FORTUNA Support Team</span>
                            </>
                          )}
                          <span>· {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        </div>

                        <div
                          className={cn(
                            "p-3.5 rounded-2xl leading-relaxed whitespace-pre-wrap shadow-sm text-xs",
                            isClient
                              ? "bg-emerald-500 text-slate-950 font-medium rounded-br-xs"
                              : "bg-slate-950 border border-border/80 text-slate-200 rounded-bl-xs"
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

              {/* Reply Form */}
              <form onSubmit={handleSendReply} className="p-4 border-t border-border/70 bg-slate-950 flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Type message to PARS FORTUNA team..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="flex-1 px-4 py-2.5 text-xs rounded-xl bg-slate-900 border border-border/80 text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim()}
                  className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  <Send size={13} />
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-xs">
              <Headphones size={36} className="opacity-30 mb-2" />
              <span>Select an inquiry from the left to view messages</span>
            </div>
          )}
        </div>
      </div>

      {/* New Inquiry Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl border border-emerald-500/30 bg-slate-900 p-6 shadow-2xl space-y-6 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-border/80">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                  <Headphones size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Create Support Inquiry</h3>
                  <p className="text-xs text-slate-400">Direct transmission to PARS FORTUNA desk</p>
                </div>
              </div>
              <button
                onClick={() => setShowNewModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateThread} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Assistance with RAG retrieval parameters or custom integration"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-border/80 text-white outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-border/80 text-white outline-none focus:border-emerald-500"
                  >
                    <option value="technical">Technical Support</option>
                    <option value="integration">SDK & API Integration</option>
                    <option value="billing">Subscription & Billing</option>
                    <option value="general">General Question</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-border/80 text-white outline-none focus:border-emerald-500"
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                    <option value="urgent">Urgent Escalation</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Your Message</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Describe what you need assistance with..."
                  value={initialMessage}
                  onChange={(e) => setInitialMessage(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-950 border border-border/80 text-white outline-none focus:border-emerald-500 leading-relaxed resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !subject.trim() || !initialMessage.trim()}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
                >
                  {creating && <Loader2 size={14} className="animate-spin" />}
                  <span>{creating ? "Transmitting..." : "Send Inquiry"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
