import React, { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient, SupportThread, SupportMessage } from "@/types";
import {
  listSupportThreads,
  createSupportThread,
  getSupportMessages,
  sendSupportMessage,
  getWebSocketUrl,
} from "@/lib/api";
import {
  Headphones,
  Plus,
  Send,
  ShieldCheck,
  User,
  MessageSquare,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  X,
  RefreshCw,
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
  const [sending, setSending] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);

  // New ticket state
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<"technical" | "billing" | "integration" | "general">("technical");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");
  const [initialMessage, setInitialMessage] = useState("");
  const [creating, setCreating] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isFirstLoad = useRef(true);
  const wsRef = useRef<WebSocket | null>(null);
  const activeThreadIdRef = useRef(selectedThreadId);

  useEffect(() => {
    activeThreadIdRef.current = selectedThreadId;
  }, [selectedThreadId]);

  // 1. Load threads & set up real-time live WebSocket
  const loadThreads = async (silent = false) => {
    try {
      if (!silent && isFirstLoad.current) setLoading(true);
      const data = await listSupportThreads(activeTenant.id);
      setThreads(data);
      if (data.length > 0 && !selectedThreadId) {
        setSelectedThreadId(data[0].id);
      }
    } catch (err) {
      console.error("Failed to load threads:", err);
    } finally {
      if (!silent) setLoading(false);
      isFirstLoad.current = false;
    }
  };

  useEffect(() => {
    loadThreads();

    // Connect to global support WebSocket
    let ws: WebSocket | null = null;
    let reconnectTimeout: any = null;

    const connectGlobalWs = () => {
      try {
        const wsUrl = getWebSocketUrl("/support/ws/global");
        ws = new WebSocket(wsUrl);

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === "thread_created" || data.type === "thread_updated" || data.type === "thread_status_changed") {
              loadThreads(true);
            }
          } catch (e) {
            console.error("Global WS parsing error:", e);
          }
        };

        ws.onerror = (e) => {
          console.warn("Global WS error, will reconnect:", e);
        };

        ws.onclose = () => {
          reconnectTimeout = setTimeout(connectGlobalWs, 3000);
        };
      } catch (err) {
        console.error("Global WS connection error:", err);
      }
    };

    connectGlobalWs();

    const interval = setInterval(() => {
      loadThreads(true);
    }, 5000);

    return () => {
      clearInterval(interval);
      clearTimeout(reconnectTimeout);
      if (ws) ws.close();
    };
  }, [activeTenant.id]);

  // 2. Load messages for selected thread & connect to live thread WebSocket
  const loadMessages = async (threadId: string, silent = false) => {
    if (!silent) setMsgsLoading(true);
    try {
      const data = await getSupportMessages(threadId);
      setMessages(data);
    } catch (err) {
      console.error("Failed to load messages:", err);
    } finally {
      if (!silent) setMsgsLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedThreadId) return;
    loadMessages(selectedThreadId);

    let ws: WebSocket | null = null;
    let reconnectTimeout: any = null;

    const connectThreadWs = () => {
      try {
        const wsUrl = getWebSocketUrl(`/support/ws/threads/${selectedThreadId}`);
        ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === "new_message" && data.message) {
              const incoming = data.message;
              setMessages((prev) => {
                const exists = prev.some((m) => m.id === incoming.id);
                if (exists) return prev;
                return [...prev, incoming];
              });
            }
          } catch (e) {
            console.error("Thread WS parsing error:", e);
          }
        };

        ws.onerror = (e) => {
          console.warn("Thread WS error, will reconnect:", e);
        };

        ws.onclose = () => {
          reconnectTimeout = setTimeout(connectThreadWs, 3000);
        };
      } catch (err) {
        console.error("Thread WS connection error:", err);
      }
    };

    connectThreadWs();

    const interval = setInterval(() => {
      loadMessages(selectedThreadId, true);
    }, 4000);

    return () => {
      clearInterval(interval);
      clearTimeout(reconnectTimeout);
      if (ws) ws.close();
      wsRef.current = null;
    };
  }, [selectedThreadId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedThreadId || sending) return;
    const text = replyText.trim();
    setReplyText("");
    setSending(true);

    // Optimistic message append
    const tempId = crypto.randomUUID();
    const optimisticMsg: SupportMessage = {
      id: tempId,
      threadId: selectedThreadId,
      senderType: "client",
      senderName: activeTenant.name,
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    // Send via WebSocket if open, else fallback to HTTP API
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(
          JSON.stringify({
            sender_type: "client",
            sender_name: activeTenant.name,
            content: text,
          })
        );
        setSending(false);
        return;
      } catch (e) {
        console.warn("WS send failed, fallback to HTTP:", e);
      }
    }

    try {
      const created = await sendSupportMessage(selectedThreadId, {
        sender_type: "client",
        sender_name: activeTenant.name,
        content: text,
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? (created as SupportMessage) : m))
      );
    } catch (err) {
      console.error("Failed to send message via HTTP:", err);
    } finally {
      setSending(false);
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
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-fade-in font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl lg:text-2xl font-extrabold text-white">
              Direct Engineering Support Desk
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#ccff00]/15 text-[#ccff00] border border-[#ccff00]/30 font-semibold uppercase flex items-center gap-1.5 shadow-[0_0_10px_rgba(204,255,0,0.15)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ccff00] animate-pulse" />
              <span>REAL-TIME HOTLINE</span>
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Direct real-time communications channel with the PARS FORTUNA engineering desk. Messages sync automatically without page reload.
          </p>
        </div>

        <button
          onClick={() => setShowNewModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#ccff00] hover:bg-[#d9ff33] text-[#050608] font-bold text-xs transition-all shadow-[0_0_15px_rgba(204,255,0,0.25)] hover:shadow-[0_0_22px_rgba(204,255,0,0.4)] cursor-pointer font-mono"
        >
          <Plus size={15} />
          <span>New Support Inquiry</span>
        </button>
      </div>

      {/* Main Support Desk Box */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-white/10 bg-[#090a0f] overflow-hidden shadow-2xl h-[650px]">
        {/* Left 4 Cols: Threads List */}
        <div className="lg:col-span-4 border-r border-white/10 bg-[#050608] flex flex-col h-full font-mono">
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <span className="text-xs font-bold text-white">Inquiry History</span>
            <span className="text-[10px] text-[#ccff00]">{threads.length} Tickets</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/10">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-zinc-400 text-xs">
                <Loader2 size={16} className="animate-spin mr-2 text-[#ccff00]" />
                Loading inquiries...
              </div>
            ) : threads.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center text-zinc-500 text-xs p-4">
                <Headphones size={32} className="opacity-30 mb-2" />
                <span>No support tickets opened yet. Click "New Support Inquiry" to contact the engineering team.</span>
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
                        ? "bg-[#ccff00]/10 border-l-2 border-[#ccff00]"
                        : "hover:bg-[#12141c]/60"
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
                            ? "bg-[#ccff00]/15 text-[#ccff00] border border-[#ccff00]/30"
                            : "bg-[#12141c] text-zinc-400"
                        )}
                      >
                        {t.status}
                      </span>
                    </div>

                    <p className="text-[11px] text-zinc-400 line-clamp-1">
                      {t.lastMessage || "No messages yet"}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-zinc-500 pt-0.5">
                      <span className="capitalize">{t.category}</span>
                      <span>{new Date(t.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right 8 Cols: Live Chat Area */}
        <div className="lg:col-span-8 flex flex-col h-full bg-[#090a0f]">
          {activeThread ? (
            <>
              {/* Header */}
              <div className="px-6 py-4 border-b border-white/10 bg-[#050608] flex items-center justify-between shrink-0 font-mono">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{activeThread.subject}</h3>
                    <span className="text-[10px] px-2 py-0.2 rounded bg-[#12141c] text-zinc-300 border border-white/10 capitalize">
                      {activeThread.category}
                    </span>
                  </div>
                  <span className="text-[10px] text-zinc-400">
                    Priority: <strong className="uppercase text-[#ccff00]">{activeThread.priority}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-[#ccff00] bg-[#ccff00]/10 px-3 py-1 rounded-full border border-[#ccff00]/20">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>PARS FORTUNA Desk Live</span>
                </div>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs font-mono">
                {msgsLoading && messages.length === 0 ? (
                  <div className="flex items-center justify-center py-16 text-zinc-400">
                    <Loader2 size={16} className="animate-spin mr-2 text-[#ccff00]" />
                    Loading messages...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center text-zinc-500">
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
                        <div className="flex items-center gap-1.5 mb-1 text-[10px] text-zinc-500">
                          {isClient ? (
                            <>
                              <span className="font-semibold text-zinc-300">{m.senderName || "You"}</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck size={11} className="text-[#ccff00]" />
                              <span className="font-bold text-[#ccff00]">PARS FORTUNA Operations Desk</span>
                            </>
                          )}
                          <span>· {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        </div>

                        <div
                          className={cn(
                            "p-3.5 rounded-2xl leading-relaxed whitespace-pre-wrap shadow-sm text-xs",
                            isClient
                              ? "bg-[#ccff00] text-[#050608] font-semibold rounded-br-xs"
                              : "bg-[#050608] border border-white/10 text-zinc-200 rounded-bl-xs"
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
              <form onSubmit={handleSendReply} className="p-4 border-t border-white/10 bg-[#050608] flex items-center gap-2 font-mono">
                <input
                  type="text"
                  placeholder="Type message to PARS FORTUNA team..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="flex-1 px-4 py-2.5 text-xs rounded-lg bg-[#090a0f] border border-white/10 text-white placeholder:text-zinc-500 outline-none focus:border-[#ccff00] transition-colors"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || sending}
                  className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-[#ccff00] hover:bg-[#d9ff33] text-[#050608] transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {sending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 text-xs font-mono">
              <Headphones size={36} className="opacity-30 mb-2" />
              <span>Select an inquiry from the left to view messages</span>
            </div>
          )}
        </div>
      </div>

      {/* New Inquiry Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in font-['Google_Sans',sans-serif]">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#090a0f] p-6 shadow-2xl space-y-6 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#ccff00]/10 border border-[#ccff00]/20 text-[#ccff00] flex items-center justify-center font-bold shadow-[0_0_10px_rgba(204,255,0,0.15)]">
                  <Headphones size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white font-mono">Create Support Inquiry</h3>
                  <p className="text-xs text-zinc-400">Direct transmission to PARS FORTUNA engineering desk</p>
                </div>
              </div>
              <button
                onClick={() => setShowNewModal(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-[#12141c] transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateThread} className="space-y-4 text-xs font-mono">
              <div>
                <label className="block font-semibold text-zinc-300 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Assistance with RAG retrieval parameters or custom integration"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-white outline-none focus:border-[#ccff00] transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-zinc-300 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-white outline-none focus:border-[#ccff00] transition-colors"
                  >
                    <option value="technical">Technical Support</option>
                    <option value="integration">SDK &amp; API Integration</option>
                    <option value="billing">Subscription &amp; Billing</option>
                    <option value="general">General Question</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-zinc-300 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-white outline-none focus:border-[#ccff00] transition-colors"
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                    <option value="urgent">Urgent Escalation</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-zinc-300 mb-1">Your Message</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Describe what you need assistance with..."
                  value={initialMessage}
                  onChange={(e) => setInitialMessage(e.target.value)}
                  className="w-full p-3.5 rounded-lg bg-[#050608] border border-white/10 text-white outline-none focus:border-[#ccff00] leading-relaxed resize-none transition-colors"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-lg bg-[#050608] hover:bg-[#12141c] border border-white/10 text-zinc-300 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !subject.trim() || !initialMessage.trim()}
                  className="flex items-center gap-2 px-5 py-2 rounded-lg bg-[#ccff00] hover:bg-[#d9ff33] text-[#050608] font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
                >
                  {creating && <Loader2 size={14} className="animate-spin text-[#050608]" />}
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
