import React from "react";
import { cn } from "@/lib/utils";
import type { PortalTab } from "@/types";
import {
  LayoutDashboard,
  Database,
  Bot,
  KeyRound,
  CreditCard,
  Headphones,
  Sparkles,
  ExternalLink,
  Code2,
  Cpu,
} from "lucide-react";

const NAV_ITEMS: { id: PortalTab; label: string; icon: React.ElementType; badge?: string }[] = [
  { id: "overview", label: "Dashboard & Overview", icon: LayoutDashboard },
  { id: "knowledge", label: "Data Library & Ingestion", icon: Database },
  { id: "chatbot", label: "Chatbot Agent Studio", icon: Bot },
  { id: "credentials", label: "API Credentials & SDK", icon: KeyRound },
  { id: "billing", label: "Cost & Subscriptions", icon: CreditCard },
  { id: "support", label: "Support & Direct Line", icon: Headphones },
];

export function PortalSidebar({
  activeTab,
  onSelectTab,
}: {
  activeTab: PortalTab;
  onSelectTab: (tab: PortalTab) => void;
}) {
  return (
    <aside className="w-64 border-r border-border/70 bg-[#090d16]/95 flex flex-col justify-between shrink-0 p-3 select-none">
      <div className="space-y-1">
        <div className="px-3 pt-2 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          Platform Services
        </div>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={cn(
                "w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer",
                isActive
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-xs"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
              )}
            >
              <div className="flex items-center gap-3">
                <Icon
                  size={16}
                  className={cn(
                    "transition-colors shrink-0",
                    isActive ? "text-emerald-400" : "text-slate-400 group-hover:text-slate-200"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge && (
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom Service Card */}
      <div className="p-3.5 rounded-2xl border border-border/80 bg-slate-900/60 space-y-2 text-xs">
        <div className="flex items-center gap-2 text-emerald-400 font-bold">
          <Cpu size={14} />
          <span>RAG Hybrid Engine</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          Dense Qdrant Vector + BM25 Lexical Keyword search with reciprocal rank fusion.
        </p>
        <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-border/50 font-mono">
          <span>v1.0.0 FORTUNA</span>
          <span className="text-emerald-400 font-semibold">100% ISOLATED</span>
        </div>
      </div>
    </aside>
  );
}
