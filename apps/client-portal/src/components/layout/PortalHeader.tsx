import React from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient } from "@/types";
import {
  Building2,
  Cpu,
  ChevronDown,
  Headphones,
  Plus,
  ShieldCheck,
  Zap,
  Globe,
  ArrowLeft,
} from "lucide-react";

export function PortalHeader({
  activeTenant,
  tenants,
  onSelectTenant,
  onOpenOnboarding,
  onOpenBilling,
  onToggleSupport,
  onGoHome,
  supportOpenCount,
}: {
  activeTenant: BusinessClient | null;
  tenants: BusinessClient[];
  onSelectTenant: (tenant: BusinessClient) => void;
  onOpenOnboarding: () => void;
  onOpenBilling: () => void;
  onToggleSupport: () => void;
  onGoHome: () => void;
  supportOpenCount: number;
}) {
  return (
    <header className="h-16 border-b border-[#27272a] bg-[#121215]/90 backdrop-blur-md px-6 flex items-center justify-between shrink-0 sticky top-0 z-40">
      {/* Brand & Client Workspace Selector */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600/10 border border-blue-500/30 text-blue-500 flex items-center justify-center font-bold text-sm">
            <Cpu size={17} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm tracking-tight text-white">
                PARS FORTUNA
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-300 border border-zinc-700 uppercase font-semibold">
                CLIENT CONSOLE
              </span>
            </div>
            <p className="text-[10px] text-zinc-400">Isolated Enterprise Instance</p>
          </div>
        </div>

        <div className="h-5 w-px bg-zinc-800" />

        {/* Tenant Selector Dropdown */}
        <div className="relative group">
          <select
            value={activeTenant?.id || ""}
            onChange={(e) => {
              const selected = tenants.find((t) => t.id === e.target.value);
              if (selected) onSelectTenant(selected);
            }}
            className="appearance-none pl-8 pr-8 py-1.5 rounded-lg border border-[#27272a] bg-[#09090b] text-xs font-semibold text-white outline-none hover:border-zinc-700 focus:border-blue-500 transition-all cursor-pointer shadow-2xs"
          >
            {tenants.map((t) => (
              <option key={t.id} value={t.id} className="bg-[#121215] text-zinc-200">
                {t.name} ({t.slug})
              </option>
            ))}
          </select>
          <Building2 size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-blue-400 pointer-events-none" />
          <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
        </div>

        <button
          onClick={onOpenOnboarding}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-zinc-700 hover:border-zinc-500 text-[11px] font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
          title="Onboard another business account"
        >
          <Plus size={12} />
          <span>New Business</span>
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Return to Service Homepage */}
        <button
          onClick={onGoHome}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
        >
          <Globe size={13} className="text-zinc-400" />
          <span>Service Overview</span>
        </button>

        {/* Gateway Status Badge */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-lg bg-[#09090b] border border-[#27272a] text-[11px] text-zinc-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-mono text-[10px] text-zinc-300">GATEWAY ONLINE</span>
        </div>

        {/* Subscription Plan Pill */}
        <button
          onClick={onOpenBilling}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/10 border border-blue-500/30 text-blue-400 hover:bg-blue-600/20 text-xs font-bold transition-all cursor-pointer"
        >
          <Zap size={13} />
          <span className="capitalize">{activeTenant?.subscriptionTier || "Pro"} Plan</span>
          <span className="text-[10px] font-normal text-blue-300/80">
            (${activeTenant?.subscriptionTier === "starter" ? "29" : activeTenant?.subscriptionTier === "enterprise" ? "299" : "99"}/mo)
          </span>
        </button>

        {/* Live Support Button */}
        <button
          onClick={onToggleSupport}
          className="relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-[#27272a] text-xs font-semibold text-zinc-200 hover:text-white transition-all cursor-pointer"
        >
          <Headphones size={14} className="text-blue-400" />
          <span>Support Desk</span>
          {supportOpenCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping absolute -top-0.5 -right-0.5" />
          )}
        </button>
      </div>
    </header>
  );
}
