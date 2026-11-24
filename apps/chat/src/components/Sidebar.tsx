import React from "react";
import {
  MessageSquare,
  Plus,
  Trash2,
  ChevronRight,
  Clock,
  Sparkles,
} from "lucide-react";
import type { Conversation } from "../types";

interface SidebarProps {
  conversations: Conversation[];
  activeConvId: string;
  onSelectConv: (id: string) => void;
  onNewChat: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({
  conversations,
  activeConvId,
  onSelectConv,
  onNewChat,
  isOpen,
  onClose,
}: SidebarProps) {
  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 w-64 border-r border-white/10 bg-[#07080c] flex flex-col shrink-0 transition-transform duration-300 md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* New Chat Action */}
        <div className="p-3 border-b border-white/5">
          <button
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#ccff00] text-black font-bold text-xs hover:bg-[#b8e600] shadow-[0_0_15px_rgba(204,255,0,0.25)] transition-all cursor-pointer"
          >
            <Plus size={14} />
            <span>New Chat Session</span>
          </button>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          <div className="px-2 py-1 text-[10px] font-mono text-neutral-500 uppercase tracking-wider">
            History Sessions ({conversations.length})
          </div>

          {conversations.length === 0 ? (
            <div className="p-4 text-center text-xs text-neutral-500">
              <MessageSquare size={24} className="mx-auto mb-2 opacity-30" />
              <span>No chat history yet.</span>
            </div>
          ) : (
            conversations.map((conv) => {
              const isActive = conv.id === activeConvId;
              return (
                <button
                  key={conv.id}
                  onClick={() => {
                    onSelectConv(conv.id);
                    onClose();
                  }}
                  className={`w-full text-left p-2.5 rounded-xl text-xs transition-all flex items-center justify-between group cursor-pointer ${
                    isActive
                      ? "bg-white/[0.08] text-white border border-[#ccff00]/30 shadow-[0_0_10px_rgba(204,255,0,0.1)]"
                      : "text-neutral-400 hover:text-white hover:bg-white/[0.03] border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <MessageSquare
                      size={13}
                      className={isActive ? "text-[#ccff00]" : "text-neutral-500 group-hover:text-neutral-300"}
                    />
                    <span className="truncate font-medium block">
                      {conv.title || "Untitled Session"}
                    </span>
                  </div>

                  <ChevronRight
                    size={12}
                    className={`opacity-0 group-hover:opacity-100 transition-opacity ${
                      isActive ? "opacity-100 text-[#ccff00]" : "text-neutral-500"
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        {/* Bottom Specs Note */}
        <div className="p-3 border-t border-white/5 bg-white/[0.01]">
          <div className="flex items-center gap-2 text-[10px] text-neutral-400 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ccff00]" />
            <span>L1 Exact + L2 Semantic RAG</span>
          </div>
        </div>
      </aside>
    </>
  );
}
