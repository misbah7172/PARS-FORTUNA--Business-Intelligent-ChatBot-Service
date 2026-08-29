import React, { useState } from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient } from "@/types";
import { useAuth } from "@/context/AuthContext";
import {
  Building2,
  Cpu,
  ChevronDown,
  Headphones,
  Plus,
  ShieldCheck,
  Zap,
  Globe,
  LogOut,
  User,
  CheckCircle2,
} from "lucide-react";
import { FortunaLogo } from "@/components/common/FortunaLogo";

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
  const { user, role, logout } = useAuth();
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const getInitials = () => {
    if (user?.displayName) {
      return user.displayName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    if (user?.email) {
      return user.email.slice(0, 2).toUpperCase();
    }
    return "PF";
  };

  return (
    <header className="h-16 border-b border-white/[0.06] bg-[#050608]/90 backdrop-blur-xl px-6 flex items-center justify-between shrink-0 sticky top-0 z-40">
      {/* Brand & Client Workspace Selector */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#090a0f] border border-white/10 flex items-center justify-center shadow-[0_0_12px_rgba(204,255,0,0.25)]">
            <FortunaLogo size={18} glow />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm tracking-tight text-white font-mono">
                PARS FORTUNA
              </span>
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#12141c] text-[#ccff00] border border-[#ccff00]/30 uppercase font-semibold">
                CONSOLE
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 font-mono">Isolated Enterprise Instance</p>
          </div>
        </div>

        <div className="h-5 w-px bg-white/10" />

        {/* Tenant Selector (Strictly filtered to this user's businesses) */}
        {tenants.length > 1 ? (
          <div className="relative group">
            <select
              value={activeTenant?.id || ""}
              onChange={(e) => {
                const selected = tenants.find((t) => t.id === e.target.value);
                if (selected) onSelectTenant(selected);
              }}
              className="appearance-none pl-8 pr-8 py-1.5 rounded-lg border border-white/10 bg-[#090a0f] text-xs font-semibold text-white outline-none hover:border-[#ccff00]/40 focus:border-[#ccff00] transition-all cursor-pointer shadow-2xs font-mono"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id} className="bg-[#090a0f] text-zinc-200">
                  {t.name} ({t.slug})
                </option>
              ))}
            </select>
            <Building2 size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#ccff00] pointer-events-none" />
            <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
          </div>
        ) : (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/10 bg-[#090a0f] text-xs font-semibold text-white shadow-2xs font-mono">
            <Building2 size={13} className="text-[#ccff00]" />
            <span>{activeTenant?.name || "My Business"}</span>
            {activeTenant?.slug && (
              <span className="text-[10px] text-zinc-500">({activeTenant.slug})</span>
            )}
          </div>
        )}

        <button
          onClick={onOpenOnboarding}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-white/20 hover:border-[#ccff00]/50 text-[11px] font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer font-mono"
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
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#090a0f] hover:bg-[#12141c] border border-white/10 text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer font-mono"
        >
          <Globe size={13} className="text-zinc-500" />
          <span>Architecture &amp; Docs</span>
        </button>

        {/* Subscription Plan Pill */}
        <button
          onClick={onOpenBilling}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ccff00]/10 border border-[#ccff00]/30 text-[#ccff00] hover:bg-[#ccff00]/20 text-xs font-bold transition-all cursor-pointer font-mono shadow-[0_0_12px_rgba(204,255,0,0.15)]"
        >
          <Zap size={13} />
          <span className="capitalize">{activeTenant?.subscriptionTier || "Pro"} Plan</span>
          <span className="text-[10px] font-normal text-[#ccff00]/80">
            (${activeTenant?.subscriptionTier === "free" ? "0" : activeTenant?.subscriptionTier === "starter" ? "29" : activeTenant?.subscriptionTier === "enterprise" ? "299" : "99"}/mo)
          </span>
        </button>

        {/* Live Support Button */}
        <button
          onClick={onToggleSupport}
          className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#090a0f] hover:bg-[#12141c] border border-white/10 text-xs font-semibold text-zinc-200 hover:text-white transition-all cursor-pointer font-mono"
        >
          <Headphones size={13} className="text-[#ccff00]" />
          <span>Support Desk</span>
          {supportOpenCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-[#ccff00] animate-ping absolute -top-0.5 -right-0.5" />
          )}
        </button>

        {/* User Account & Role Chip */}
        <div className="relative">
          <button
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-xl bg-[#090a0f] hover:bg-[#12141c] border border-white/10 transition-all cursor-pointer"
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt="Avatar"
                className="w-6 h-6 rounded-lg object-cover border border-white/10"
              />
            ) : (
              <div className="w-6 h-6 rounded-lg bg-[#ccff00]/10 border border-[#ccff00]/30 text-[#ccff00] flex items-center justify-center font-bold text-[10px] font-mono">
                {getInitials()}
              </div>
            )}
            <div className="text-left hidden sm:block">
              <span className="text-xs font-semibold text-white block leading-tight truncate max-w-[120px]">
                {user?.displayName || user?.email?.split("@")[0] || "Client"}
              </span>
              <span className="text-[9px] font-mono text-[#ccff00] uppercase block font-bold leading-tight">
                {role === "owner" ? "BUSINESS OWNER" : "ADMIN"}
              </span>
            </div>
            <ChevronDown size={12} className="text-zinc-500" />
          </button>

          {/* User Dropdown */}
          {showUserDropdown && (
            <div
              className="absolute right-0 mt-2 w-56 rounded-xl border border-white/10 bg-[#090a0f] p-2 shadow-2xl space-y-1 text-xs z-50 animate-scale-in"
              onClick={() => setShowUserDropdown(false)}
            >
              <div className="px-3 py-2 border-b border-white/10">
                <span className="font-semibold text-white block truncate">
                  {user?.displayName || "Enterprise User"}
                </span>
                <span className="text-[10px] text-zinc-500 truncate block font-mono">
                  {user?.email}
                </span>
                <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#ccff00]/10 border border-[#ccff00]/30 text-[9px] font-mono text-[#ccff00] font-bold uppercase">
                  <ShieldCheck size={10} />
                  <span>ROLE: {role.toUpperCase()}</span>
                </div>
              </div>

              <button
                onClick={onGoHome}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-zinc-300 hover:text-white hover:bg-[#12141c] transition-colors text-left cursor-pointer font-mono"
              >
                <Globe size={13} className="text-zinc-500" />
                <span>Architecture &amp; Docs</span>
              </button>

              <button
                onClick={onOpenBilling}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-zinc-300 hover:text-white hover:bg-[#12141c] transition-colors text-left cursor-pointer font-mono"
              >
                <Zap size={13} className="text-[#ccff00]" />
                <span>Subscription &amp; Usage</span>
              </button>

              <div className="pt-1 border-t border-white/10">
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-red-400 hover:bg-red-950/40 transition-colors text-left cursor-pointer font-semibold font-mono"
                >
                  <LogOut size={13} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
