import React, { useState, useEffect } from "react";
import {
  Key,
  Globe,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Cpu,
  Info,
} from "lucide-react";
import {
  getStoredConfig,
  saveStoredConfig,
  checkBackendHealth,
  resetConfigToEnv,
} from "../lib/api";
import type { ConnectionConfig, HealthStatus } from "../types";

interface CredentialsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigSaved: (config: ConnectionConfig) => void;
}

export function CredentialsModal({ isOpen, onClose, onConfigSaved }: CredentialsModalProps) {
  const [config, setConfig] = useState<ConnectionConfig>(getStoredConfig());
  const [testing, setTesting] = useState(false);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setConfig(getStoredConfig());
      setTestError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTestConnection = async () => {
    setTesting(true);
    setTestError(null);
    setHealth(null);
    try {
      saveStoredConfig(config);
      const res = await checkBackendHealth();
      setHealth(res);
    } catch (err: any) {
      setTestError(err.message || "Failed to reach backend API");
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    saveStoredConfig(config);
    onConfigSaved(config);
    onClose();
  };

  const handleResetToEnv = () => {
    const envCfg = resetConfigToEnv();
    setConfig(envCfg);
    onConfigSaved(envCfg);
    setTestError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#090a0f] border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#ccff00]/10 border border-[#ccff00]/30 flex items-center justify-center text-[#ccff00] shadow-[0_0_12px_rgba(204,255,0,0.15)]">
              <Key size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">Fortuna Connection Credentials</h2>
              <p className="text-[11px] text-neutral-400">Configure API host & business client API key</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* API Base URL */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
              <Globe size={13} className="text-[#ccff00]" />
              Fortuna API Base URL
            </label>
            <input
              type="text"
              value={config.apiUrl}
              onChange={(e) => setConfig({ ...config, apiUrl: e.target.value })}
              placeholder="http://localhost:8000/api/v1"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-neutral-100 font-mono focus:outline-none focus:border-[#ccff00] focus:ring-1 focus:ring-[#ccff00] transition-all"
            />
            <p className="text-[10px] text-neutral-500">
              Default is <span className="font-mono text-neutral-400">http://localhost:8000/api/v1</span> for local development.
            </p>
          </div>

          {/* Tenant Client API Key */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-[#ccff00]" />
              Tenant Client API Key
            </label>
            <input
              type="password"
              value={config.apiKey}
              onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
              placeholder="pf_live_default_dev_key"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-neutral-100 font-mono focus:outline-none focus:border-[#ccff00] focus:ring-1 focus:ring-[#ccff00] transition-all"
            />
            <p className="text-[10px] text-neutral-500">
              Sent via <span className="font-mono text-neutral-400">X-API-Key</span> header. Default dev key is{" "}
              <code className="text-[#ccff00]/80">pf_live_default_dev_key</code>.
            </p>
          </div>

          {/* Streaming Mode Toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
            <div className="space-y-0.5">
              <span className="text-xs font-semibold text-neutral-200 block">SSE Token Streaming</span>
              <span className="text-[11px] text-neutral-400 block">
                Stream word-by-word with live latency telemetry
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={config.stream}
                onChange={(e) => setConfig({ ...config, stream: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-neutral-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#ccff00] peer-checked:after:bg-black"></div>
            </label>
          </div>

          {/* Backend AI Provider Note */}
          <div className="p-3.5 rounded-xl bg-[#ccff00]/5 border border-[#ccff00]/20 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#ccff00]">
              <Cpu size={14} />
              <span>Where to add AI Provider Keys?</span>
            </div>
            <p className="text-[11px] text-neutral-300 leading-relaxed">
              To connect real LLMs (OpenRouter, OpenAI, Gemini, Claude), add your key to{" "}
              <code className="px-1.5 py-0.5 rounded bg-black/40 text-white font-mono text-[10px]">.env</code> in the project root:
            </p>
            <div className="p-2 rounded bg-black/50 font-mono text-[10px] text-neutral-400 overflow-x-auto space-y-0.5">
              <div>LLM_PROVIDER=openrouter</div>
              <div>OPENROUTER_API_KEY=sk-or-v1-...</div>
            </div>
          </div>

          {/* Connection Test Output */}
          {health && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
              <CheckCircle2 size={16} className="shrink-0" />
              <span>Backend connection verified! API is online and responding.</span>
            </div>
          )}

          {testError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{testError}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testing}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-neutral-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {testing ? <Loader2 size={13} className="animate-spin text-[#ccff00]" /> : <RefreshCw size={13} />}
              <span>Test Connection</span>
            </button>
            <button
              type="button"
              onClick={handleResetToEnv}
              className="text-[11px] text-neutral-400 hover:text-[#ccff00] underline transition-colors cursor-pointer"
            >
              Reset to .env
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-neutral-400 hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#ccff00] text-black hover:bg-[#b8e600] shadow-[0_0_15px_rgba(204,255,0,0.3)] transition-all cursor-pointer"
            >
              <CheckCircle2 size={14} />
              <span>Save & Apply</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
