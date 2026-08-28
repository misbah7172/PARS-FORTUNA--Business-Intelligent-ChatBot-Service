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
        const wsUrl = `ws://127.0.0.1:8000/api/v1/support/ws/global`;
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
        const wsUrl = `ws://127.0.0.1:8000/api/v1/support/ws/threads/${selectedThreadId}`;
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
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#00e5ff]/15 text-[#00e5ff] border border-[#00e5ff]/30 font-semibold uppercase flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00e5ff] animate-pulse" />
              <span>REAL-TIME HOTLINE</span>
            </span>
          </div>
          <p className="text-xs text-[#8a8d9b] mt-1">
            Direct real-time communications channel with the PARS FORTUNA engineering desk. Messages sync automatically without page reload.
          </p>
        </div>

        <button
          onClick={() => setShowNewModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00e5ff] hover:bg-[#33ebff] text-[#08090c] font-bold text-xs transition-all shadow-[0_0_15px_rgba(0,229,255,0.2)] cursor-pointer font-mono"
        >
          <Plus size={15} />
          <span>New Support Inquiry</span>
        </button>
      </div>

      {/* Main Support Desk Box */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[#1e212b] bg-[#0b0d12] overflow-hidden shadow-2xl h-[650px]">
        {/* Left 4 Cols: Threads List */}
        <div className="lg:col-span-4 border-r border-[#1e212b] bg-[#08090c] flex flex-col h-full font-mono">
          <div className="p-4 border-b border-[#1e212b] flex items-center justify-between">
            <span className="text-xs font-bold text-white">Inquiry History</span>
            <span className="text-[10px] text-[#00e5ff]">{threads.length} Tickets</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#1e212b]">
            {loading ? (
              <div className="flex items-center justify-center py-16 text-[#8a8d9b] text-xs">
                <Loader2 size={16} className="animate-spin mr-2 text-[#00e5ff]" />
                Loading inquiries...
              </div>
            ) : threads.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center text-[#8a8d9b] text-xs p-4">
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
                        ? "bg-[#00e5ff]/10 border-l-2 border-[#00e5ff]"
                        : "hover:bg-[#12141a]/60"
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
                            ? "bg-[#00e5ff]/15 text-[#00e5ff] border border-[#00e5ff]/30"
                            : "bg-[#161820] text-[#8a8d9b]"
                        )}
                      >
                        {t.status}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#8a8d9b] line-clamp-1">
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
        <div className="lg:col-span-8 flex flex-col h-full bg-[#0b0d12]">
          {activeThread ? (
            <>
              {/* Header */}
              <div className="px-6 py-4 border-b border-[#1e212b] bg-[#08090c] flex items-center justify-between shrink-0 font-mono">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{activeThread.subject}</h3>
                    <span className="text-[10px] px-2 py-0.2 rounded bg-[#161820] text-zinc-300 border border-[#1e212b] capitalize">
                      {activeThread.category}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#8a8d9b]">
                    Priority: <strong className="uppercase text-[#00e5ff]">{activeThread.priority}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-[#00e5ff] bg-[#00e5ff]/10 px-3 py-1 rounded-full border border-[#00e5ff]/20">
                  <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
                  <span>PARS FORTUNA Desk Live</span>
                </div>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
                {msgsLoading && messages.length === 0 ? (
                  <div className="flex items-center justify-center py-16 text-[#8a8d9b] font-mono">
                    <Loader2 size={16} className="animate-spin mr-2 text-[#00e5ff]" />
                    Loading messages...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center text-[#8a8d9b]">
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
                        <div className="flex items-center gap-1.5 mb-1 text-[10px] text-[#8a8d9b] font-mono">
                          {isClient ? (
                            <>
                              <span className="font-semibold text-zinc-200">{m.senderName || "You"}</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck size={11} className="text-[#00e5ff]" />
                              <span className="font-bold text-[#00e5ff]">PARS FORTUNA Operations Desk</span>
                            </>
                          )}
                          <span>· {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        </div>

                        <div
                          className={cn(
                            "p-3.5 rounded-2xl leading-relaxed whitespace-pre-wrap shadow-sm text-xs",
                            isClient
                              ? "bg-[#00e5ff] text-[#08090c] font-semibold rounded-br-xs"
                              : "bg-[#0e1015] border border-[#1e212b] text-zinc-200 rounded-bl-xs"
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
              <form onSubmit={handleSendReply} className="p-4 border-t border-[#1e212b] bg-[#08090c] flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Type message to PARS FORTUNA team..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="flex-1 px-4 py-2.5 text-xs rounded-lg bg-[#0e1015] border border-[#1e212b] text-white placeholder:text-[#8a8d9b] outline-none focus:border-[#00e5ff]"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || sending}
                  className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-[#00e5ff] hover:bg-[#33ebff] text-[#08090c] transition-all shadow-xs disabled:opacity-50 cursor-pointer font-mono"
                >
                  {sending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-[#8a8d9b] text-xs">
              <Headphones size={36} className="opacity-30 mb-2" />
              <span>Select an inquiry from the left to view messages</span>
            </div>
          )}
        </div>
      </div>

      {/* New Inquiry Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-fade-in font-sans">
          <div className="w-full max-w-lg rounded-2xl border border-[#1e212b] bg-[#0b0d12] p-6 shadow-2xl space-y-6 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e212b]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#00e5ff]/10 border border-[#00e5ff]/20 text-[#00e5ff] flex items-center justify-center font-bold">
                  <Headphones size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white font-mono">Create Support Inquiry</h3>
                  <p className="text-xs text-[#8a8d9b]">Direct transmission to PARS FORTUNA engineering desk</p>
                </div>
              </div>
              <button
                onClick={() => setShowNewModal(false)}
                className="p-1 rounded-lg text-[#8a8d9b] hover:text-white hover:bg-[#161820] transition-colors cursor-pointer"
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
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0e1015] border border-[#1e212b] text-white outline-none focus:border-[#00e5ff]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-zinc-300 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0e1015] border border-[#1e212b] text-white outline-none focus:border-[#00e5ff]"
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
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0e1015] border border-[#1e212b] text-white outline-none focus:border-[#00e5ff]"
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
                  className="w-full p-3.5 rounded-lg bg-[#0e1015] border border-[#1e212b] text-white outline-none focus:border-[#00e5ff] leading-relaxed resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-lg bg-[#0e1015] hover:bg-[#161820] border border-[#1e212b] text-zinc-300 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !subject.trim() || !initialMessage.trim()}
                  className="flex items-center gap-2 px-5 py-2 rounded-lg bg-[#00e5ff] hover:bg-[#33ebff] text-[#08090c] font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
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
