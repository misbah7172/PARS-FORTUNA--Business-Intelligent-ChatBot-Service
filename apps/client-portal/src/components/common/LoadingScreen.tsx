import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { ShieldCheck, Cpu } from "lucide-react";

export function LoadingScreen({
  message = "Authenticating with PARS FORTUNA Enterprise Cloud...",
  subtext,
}: {
  message?: string;
  subtext?: string;
}) {
  const [progress, setProgress] = useState(12);
  const [stageIndex, setStageIndex] = useState(0);

  const stages = [
    "INITIALIZING ISOLATED VPC ENCLAVE...",
    "VERIFYING CRYPTOGRAPHIC TENANT AUTH...",
    "ESTABLISHING REAL-TIME WEBSOCKET HOTLINE...",
    "SYNCING NEON DB & QDRANT VECTOR SPACE...",
    "WORKSPACE ENVIRONMENT READY",
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 96) return 96;
        const increment = Math.floor(Math.random() * 12) + 6;
        const next = Math.min(prev + increment, 96);
        
        if (next < 30) setStageIndex(0);
        else if (next < 55) setStageIndex(1);
        else if (next < 80) setStageIndex(2);
        else setStageIndex(3);
        
        return next;
      });
    }, 180);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-50 h-screen w-screen flex flex-col items-center justify-center bg-[#07080b] text-[#f4f4f6] selection:bg-[#ec4899]/30 relative overflow-hidden font-sans">
      {/* ── Background Subtle Center Radial Glow ── */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,rgba(219,39,119,0.09),rgba(7,8,11,0))] pointer-events-none" />
      <div className="absolute inset-0 bg-tech-grid opacity-30 pointer-events-none" />

      {/* Center Box */}
      <div className="relative z-10 flex flex-col items-center max-w-sm w-full px-6 text-center space-y-7">
        {/* Abstract Minimal Brand Icon with Orbital Glowing Ring */}
        <div className="relative flex items-center justify-center">
          {/* Orbital Outer Ring */}
          <div className="w-16 h-16 rounded-full border border-pink-500/25 flex items-center justify-center animate-pulse">
            {/* Center Logo Box */}
            <div className="w-11 h-11 rounded-2xl bg-[#0c0d12] border border-white/10 flex items-center justify-center text-white shadow-[0_0_25px_rgba(236,72,153,0.2)]">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3L21 19H3L12 3Z"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="14" r="2.5" fill="#ec4899" />
              </svg>
            </div>
          </div>

          {/* Floating glowing particle node */}
          <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#ec4899] shadow-[0_0_10px_#ec4899]" />
        </div>

        {/* Brand & Main Headline */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-center gap-2">
            <span className="font-extrabold text-sm tracking-widest text-white uppercase font-mono">
              PARS FORTUNA
            </span>
            <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-zinc-900 text-[#ec4899] border border-pink-500/30 font-semibold">
              v1.0
            </span>
          </div>
          <p className="text-xs text-zinc-300 font-medium tracking-tight">
            {message}
          </p>
        </div>

        {/* Progress Bar Container */}
        <div className="w-full space-y-2.5 font-mono">
          {/* Bar track */}
          <div className="w-full h-1.5 rounded-full bg-zinc-900 border border-white/[0.08] p-[1px] overflow-hidden relative shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pink-600 via-pink-500 to-[#f472b6] transition-all duration-200 ease-out shadow-[0_0_12px_rgba(236,72,153,0.7)] relative"
              style={{ width: `${progress}%` }}
            >
              {/* Animated scanline beam */}
              <div className="absolute inset-0 bg-white/20 animate-data-flow" />
            </div>
          </div>

          {/* Stage label & Percentage */}
          <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono">
            <span className="text-[#ec4899] font-semibold truncate max-w-[240px] text-left">
              {stages[stageIndex]}
            </span>
            <span className="text-zinc-300 font-bold">
              {progress}%
            </span>
          </div>
        </div>

        {/* Bottom Subtext / Security Badge */}
        <div className="pt-2 flex items-center justify-center gap-2 text-[10px] font-mono text-zinc-400">
          <ShieldCheck size={12} className="text-[#ec4899]" />
          <span>STRICT ENCLAVE · 100% ISOLATED VPC</span>
        </div>
      </div>
    </div>
  );
}
