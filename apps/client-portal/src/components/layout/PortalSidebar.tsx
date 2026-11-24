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
  Cpu,
  ShieldCheck,
} from "lucide-react";

const NAV_ITEMS: { id: PortalTab; label: string; icon: React.ElementType; badge?: string }[] = [
  { id: "overview", label: "Dashboard & Metrics", icon: LayoutDashboard },
  { id: "knowledge", label: "Data Library & Ingestion", icon: Database },
  { id: "chatbot", label: "Agent Configuration", icon: Bot },
  { id: "credentials", label: "API Credentials & SDK", icon: KeyRound },
  { id: "billing", label: "Cost & Subscriptions", icon: CreditCard },
  { id: "support", label: "Direct Support Hotline", icon: Headphones },
];

export function PortalSidebar({
  activeTab,
  onSelectTab,
}: {
  activeTab: PortalTab;
  onSelectTab: (tab: PortalTab) => void;
}) {
  return (
    <aside className="w-64 border-r border-white/[0.06] bg-[#050608] flex flex-col justify-between shrink-0 p-3 select-none">
      <div className="space-y-1">
        <div className="px-3 pt-2 pb-2 text-[10px] font-bold text-zinc-500 uppercase tracking-wider font-mono">
          Tenant Console
        </div>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={cn(
                "w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer font-mono",
                isActive
                  ? "bg-[#ccff00]/10 text-[#ccff00] border border-[#ccff00]/30 shadow-[0_0_12px_rgba(204,255,0,0.1)]"
                  : "text-zinc-400 hover:text-white hover:bg-[#12141c]"
              )}
            >
              <div className="flex items-center gap-3">
                <Icon
                  size={15}
                  className={cn(
                    "transition-colors shrink-0",
                    isActive ? "text-[#ccff00]" : "text-zinc-500"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge && (
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#ccff00]/20 text-[#ccff00] font-mono">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom Service Card */}
      <div className="p-3.5 rounded-xl border border-white/10 bg-[#090a0f] space-y-2 text-xs">
        <div className="flex items-center gap-2 text-[#ccff00] font-bold font-mono">
          <Cpu size={14} />
          <span>RAG Hybrid Engine</span>
        </div>
        <p className="text-[11px] text-zinc-400 leading-relaxed">
          Dense Qdrant Vector + BM25 Lexical search with reciprocal rank fusion.
        </p>
        <div className="flex items-center justify-between text-[10px] text-zinc-500 pt-1 border-t border-white/10 font-mono">
          <span>PARS FORTUNA</span>
          <span className="text-[#ccff00] font-semibold">ISOLATED VPC</span>
        </div>
      </div>
    </aside>
  );
}
