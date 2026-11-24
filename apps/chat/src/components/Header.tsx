import React from "react";
import { FortunaLogo } from "./FortunaLogo";
import {
  Key,
  Bot,
  Plus,
  Sparkles,
  Zap,
  Activity,
  Menu,
  X,
} from "lucide-react";
import type { Chatbot } from "../types";

interface HeaderProps {
  chatbots: Chatbot[];
  selectedBotId: string;
  onSelectBot: (botId: string) => void;
  onOpenCredentials: () => void;
  onNewChat: () => void;
  onToggleSidebar: () => void;
  isBackendConnected: boolean;
  isEmbedded?: boolean;
  onCloseWidget?: () => void;
}

export function Header({
  chatbots,
  selectedBotId,
  onSelectBot,
  onOpenCredentials,
  onNewChat,
  onToggleSidebar,
  isBackendConnected,
  isEmbedded,
  onCloseWidget,
}: HeaderProps) {
  if (isEmbedded) {
    const selectedBot = chatbots.find((b) => b.id === selectedBotId);
    return (
      <header className="h-13 border-b border-white/10 bg-[#07080c] px-3.5 flex items-center justify-between shrink-0 select-none z-20">
        <div className="flex items-center gap-2.5">
          <button
            onClick={onToggleSidebar}
            className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            title="Toggle History Sidebar"
          >
            <Menu size={16} />
          </button>
          <div className="w-7 h-7 rounded-lg bg-[#090a0f] border border-white/10 flex items-center justify-center shadow-[0_0_8px_rgba(204,255,0,0.2)]">
            <FortunaLogo size={15} glow />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white tracking-wide truncate max-w-[160px]">
                {selectedBot ? `${selectedBot.avatar || "🤖"} ${selectedBot.name}` : "Fortuna AI Assistant"}
              </span>
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isBackendConnected ? "bg-[#ccff00] animate-pulse" : "bg-rose-500"
                }`}
                title={isBackendConnected ? "Connected" : "Offline"}
              />
            </div>
            <p className="text-[9px] text-neutral-400 font-mono">PARS FORTUNA</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={onNewChat}
            className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            title="Start fresh conversation"
          >
            <Plus size={16} className="text-[#ccff00]" />
          </button>
          {onCloseWidget && (
            <button
              onClick={onCloseWidget}
              className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              title="Minimize chat"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </header>
    );
  }

  return (
    <header className="h-14 border-b border-white/10 bg-[#07080c] px-4 flex items-center justify-between shrink-0 select-none z-20">
      {/* Left Brand & Sidebar Toggle */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/5 md:hidden transition-colors cursor-pointer"
          title="Toggle History Sidebar"
        >
          <Menu size={18} />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#090a0f] border border-white/10 flex items-center justify-center shadow-[0_0_12px_rgba(204,255,0,0.25)]">
            <FortunaLogo size={18} glow />
          </div>
          <div className="hidden sm:block">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold tracking-wider text-white">PARS FORTUNA</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#ccff00]/10 text-[#ccff00] border border-[#ccff00]/25 font-bold">
                CHAT SANDBOX
              </span>
            </div>
            <p className="text-[10px] text-neutral-400">Configurable RAG Test Console</p>
          </div>
        </div>
      </div>

      {/* Center: Active Chatbot Selector */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-white/[0.03] border border-white/10 text-xs">
          <Bot size={14} className="text-[#ccff00]" />
          <span className="text-[11px] text-neutral-400 hidden lg:inline">Agent:</span>
          <select
            value={selectedBotId}
            onChange={(e) => onSelectBot(e.target.value)}
            className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer pr-1"
          >
            {chatbots.map((bot) => (
              <option key={bot.id} value={bot.id} className="bg-[#090a0f] text-white">
                {bot.avatar || "🤖"} {bot.name}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={onNewChat}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-neutral-200 hover:text-white transition-all cursor-pointer shadow-xs"
          title="Start fresh conversation"
        >
          <Plus size={13} className="text-[#ccff00]" />
          <span className="hidden sm:inline">New Chat</span>
        </button>
      </div>

      {/* Right Controls: Status & Credentials */}
      <div className="flex items-center gap-2.5">
        {/* Backend Status Dot */}
        <div
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.02] border border-white/5 text-[11px]"
          title={isBackendConnected ? "Connected to Fortuna API" : "Backend unreachable"}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isBackendConnected ? "bg-[#ccff00] animate-pulse shadow-[0_0_8px_rgba(204,255,0,0.8)]" : "bg-rose-500"
            }`}
          />
          <span className="hidden md:inline text-neutral-300 font-mono text-[10px]">
            {isBackendConnected ? "API ONLINE" : "OFFLINE"}
          </span>
        </div>

        {/* Credentials Settings Button */}
        <button
          onClick={onOpenCredentials}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ccff00]/10 hover:bg-[#ccff00]/20 border border-[#ccff00]/30 text-[#ccff00] text-xs font-semibold transition-all cursor-pointer shadow-[0_0_12px_rgba(204,255,0,0.1)] hover:shadow-[0_0_16px_rgba(204,255,0,0.2)]"
          title="Configure API Host and Tenant API Key"
        >
          <Key size={13} />
          <span className="hidden sm:inline">Credentials</span>
        </button>
      </div>
    </header>
  );
}
