import React from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient } from "@/types";
import {
  Building2,
  Sparkles,
  Zap,
  ChevronDown,
  Headphones,
  Plus,
  Shield,
  CreditCard,
} from "lucide-react";

export function PortalHeader({
  activeTenant,
  tenants,
  onSelectTenant,
  onOpenOnboarding,
  onOpenBilling,
  onToggleSupport,
  supportOpenCount,
}: {
  activeTenant: BusinessClient | null;
  tenants: BusinessClient[];
  onSelectTenant: (tenant: BusinessClient) => void;
  onOpenOnboarding: () => void;
  onOpenBilling: () => void;
  onToggleSupport: () => void;
  supportOpenCount: number;
}) {
  return (
    <header className="h-16 border-b border-border/70 bg-[#0c121e]/90 backdrop-blur-md px-6 flex items-center justify-between shrink-0 sticky top-0 z-40">
      {/* Brand & Client Workspace Selector */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold text-lg neon-glow-emerald">
            ⚡
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm tracking-tight text-white">
                PARS FORTUNA
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 uppercase font-semibold">
                CLIENT CONSOLE
              </span>
            </div>
            <p className="text-[10px] text-slate-400">Headless Enterprise AI Platform</p>
          </div>
        </div>

        <div className="h-6 w-px bg-border/80" />

        {/* Tenant Selector Dropdown */}
        <div className="relative group">
          <select
            value={activeTenant?.id || ""}
            onChange={(e) => {
              const selected = tenants.find((t) => t.id === e.target.value);
              if (selected) onSelectTenant(selected);
            }}
            className="appearance-none pl-8 pr-8 py-1.5 rounded-xl border border-border/80 bg-slate-900/90 text-xs font-semibold text-white outline-none hover:border-emerald-500/40 focus:border-emerald-500 transition-all cursor-pointer shadow-2xs"
          >
            {tenants.map((t) => (
              <option key={t.id} value={t.id} className="bg-slate-900 text-slate-200">
                🏢 {t.name} ({t.slug})
              </option>
            ))}
          </select>
          <Building2 size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-emerald-400 pointer-events-none" />
          <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        </div>

        <button
          onClick={onOpenOnboarding}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-dashed border-border/80 hover:border-emerald-500/50 text-[11px] font-medium text-slate-300 hover:text-emerald-400 transition-colors cursor-pointer"
          title="Onboard another business account"
        >
          <Plus size={12} />
          <span>New Business</span>
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3.5">
        {/* Gateway Status Badge */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/80 border border-slate-800 text-[11px] text-slate-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-mono text-[10px] text-emerald-400">GATEWAY ONLINE</span>
        </div>

        {/* Subscription Plan Pill */}
        <button
          onClick={onOpenBilling}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 text-xs font-bold transition-all cursor-pointer shadow-2xs"
        >
          <Zap size={13} />
          <span className="capitalize">{activeTenant?.subscriptionTier || "Pro"} Plan</span>
          <span className="text-[10px] font-normal text-emerald-300/80">
            (${activeTenant?.subscriptionTier === "starter" ? "29" : activeTenant?.subscriptionTier === "enterprise" ? "299" : "99"}/mo)
          </span>
        </button>

        {/* Live Support Button */}
        <button
          onClick={onToggleSupport}
          className="relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-border/80 text-xs font-semibold text-slate-200 hover:text-white transition-all cursor-pointer shadow-2xs"
        >
          <Headphones size={14} className="text-emerald-400" />
          <span>Support Desk</span>
          {supportOpenCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping absolute -top-0.5 -right-0.5" />
          )}
        </button>
      </div>
    </header>
  );
}
