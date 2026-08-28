import React, { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient } from "@/types";
import {
  Cpu,
  ShieldCheck,
  Zap,
  Layers,
  Database,
  ArrowRight,
  Check,
  Terminal,
  Activity,
  Server,
  Lock,
  Search,
  Bot,
  FileText,
  Boxes,
  Sparkles,
  BarChart3,
  KeyRound,
  Radio,
  Sliders,
  ChevronRight,
  Headphones,
  EyeOff,
  Flame,
  Globe,
} from "lucide-react";

// Custom Letter Scramble Decryption Hook
function useScrambleText(targetText: string, delay: number = 100, speed: number = 35) {
  const [displayText, setDisplayText] = useState("");
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

  useEffect(() => {
    let iteration = 0;
    let timeoutId: any;
    let intervalId: any;

    timeoutId = setTimeout(() => {
      intervalId = setInterval(() => {
        setDisplayText(
          targetText
            .split("")
            .map((char, index) => {
              if (char === " " || char === "." || char === "," || char === "—" || char === "/") return char;
              if (index < iteration) {
                return targetText[index];
              }
              return chars[Math.floor(Math.random() * chars.length)];
            })
            .join("")
        );

        if (iteration >= targetText.length) {
          clearInterval(intervalId);
        }

        iteration += 1 / 2;
      }, speed);
    }, delay);

    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
    };
  }, [targetText, delay, speed]);

  return displayText || targetText;
}

export function LandingPage({
  activeTenant,
  onLaunchConsole,
  onOpenAuth,
}: {
  activeTenant: BusinessClient | null;
  onLaunchConsole: () => void;
  onOpenAuth: (mode?: "signin" | "signup") => void;
}) {
  // Scramble headline texts
  const headlineLine1 = useScrambleText("The intelligence that", 100, 30);
  const headlineLine2 = useScrambleText("never hallucinates.", 400, 30);

  // Horizontal scroll tracking for caching section
  const horizontalScrollSectionRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (!horizontalScrollSectionRef.current) return;
      const rect = horizontalScrollSectionRef.current.getBoundingClientRect();
      const totalScrollable = horizontalScrollSectionRef.current.offsetHeight - window.innerHeight;
      if (totalScrollable <= 0) return;

      const currentScroll = -rect.top;
      const progress = Math.min(Math.max(currentScroll / totalScrollable, 0), 1);
      setScrollProgress(progress);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#07080b] text-[#f4f4f6] selection:bg-[#ec4899]/30 selection:text-white relative overflow-x-hidden font-sans">
      {/* ── Background Subtle Center Radial Glow ── */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_35%,rgba(219,39,119,0.07),rgba(7,8,11,0))] pointer-events-none z-0" />
      <div className="fixed inset-0 bg-tech-grid opacity-30 pointer-events-none z-0" />

      {/* ── 1. Minimal Header Navigation ── */}
      <header className="sticky top-0 z-50 w-full px-6 lg:px-12 py-5 flex items-center justify-between backdrop-blur-md bg-[#07080b]/80 border-b border-white/[0.04]">
        {/* Left Link */}
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 hover:text-white transition-colors">
          <a href="#flow" className="flex items-center gap-1.5 cursor-pointer">
            <span className="text-[#ec4899]">→</span>
            <span>Architecture</span>
          </a>
        </div>

        {/* Center Minimal Abstract Brand Logo */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex items-center justify-center">
            {/* Minimal Geometric Triangle/Polygon with glowing node */}
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-white">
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
          <span className="font-extrabold text-sm tracking-widest text-white uppercase font-mono">
            FORTUNA
          </span>
        </div>

        {/* Right CTA Button */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => onOpenAuth("signin")}
            className="text-xs font-mono text-zinc-400 hover:text-white transition-colors cursor-pointer hidden sm:block"
          >
            Sign In
          </button>
          <button
            onClick={onLaunchConsole}
            className="px-5 py-2 rounded-xl bg-white text-[#07080b] hover:bg-zinc-200 font-semibold text-xs transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)] cursor-pointer"
          >
            {activeTenant ? "Launch Console" : "Deploy Console"}
          </button>
        </div>
      </header>

      {/* ── 2. Hero Section ── */}
      <section className="relative z-10 pt-28 pb-32 px-6 lg:px-12 max-w-7xl mx-auto flex flex-col justify-between min-h-[82vh]">
        {/* Glowing floating orbital node */}
        <div className="absolute top-20 right-[25%] pointer-events-none hidden md:flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border border-pink-500/25 flex items-center justify-center animate-pulse">
            <div className="w-2.5 h-2.5 rounded-full bg-[#ec4899] shadow-[0_0_12px_#ec4899]" />
          </div>
        </div>

        {/* Massive Editorial Headline with Letter Decryption Animation */}
        <div className="space-y-2 max-w-5xl">
          <h1 className="text-5xl sm:text-7xl lg:text-[88px] font-extrabold tracking-tight leading-[1.02] text-white">
            <span className="block text-transparent bg-clip-text bg-gradient-to-b from-white via-zinc-100 to-zinc-300">
              {headlineLine1}
            </span>
            <span className="block text-transparent bg-clip-text bg-gradient-to-b from-[#fce7f3] via-[#fbcfe8] to-[#f472b6]">
              {headlineLine2}
            </span>
          </h1>
        </div>

        {/* Bottom Hero Metadata Row */}
        <div className="pt-20 grid grid-cols-1 md:grid-cols-12 gap-8 items-end border-t border-white/[0.06] text-xs font-mono">
          {/* Left info label */}
          <div className="md:col-span-6 space-y-2">
            <div className="flex items-center gap-2 text-[#ec4899] font-bold text-[11px]">
              <span>—</span>
              <span>ABOUT FORTUNA</span>
            </div>
            <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed font-sans max-w-md">
              Pars Fortuna isolates enterprise business data in dedicated vector VPC partitions. High-throughput hybrid retrieval with sub-15ms multi-tier semantic caching.
            </p>
          </div>

          {/* Right telemetry counter badge */}
          <div className="md:col-span-6 flex md:justify-end items-center gap-6">
            <div className="text-right">
              <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Partition Isolation</div>
              <div className="text-sm font-bold text-white">100% STRICT VPC</div>
            </div>

            <div className="h-6 w-px bg-white/10" />

            <div className="text-right">
              <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Vector Latency</div>
              <div className="text-sm font-bold text-[#ec4899]">&lt; 15MS CACHED</div>
            </div>

            <div className="h-6 w-px bg-white/10" />

            <a
              href="#flow"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900/80 border border-white/10 text-zinc-300 hover:text-white hover:border-pink-500/40 transition-all text-xs"
            >
              <span>INSPECT ARCHITECTURE</span>
              <span className="text-[#ec4899]">→</span>
            </a>
          </div>
        </div>
      </section>

      {/* ── 3. Horizontal Scroll Section: How Caching Works ── */}
      <section
        ref={horizontalScrollSectionRef}
        className="relative h-[280vh] z-20"
      >
        <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-center px-6 lg:px-12 bg-[#07080b]/95 backdrop-blur-xl border-y border-white/[0.05]">
          {/* Section header inside sticky viewport */}
          <div className="max-w-7xl mx-auto w-full mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-mono text-[#ec4899]">
                <span>—</span>
                <span>INTELLIGENT CACHING PIPELINE</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                Sub-15ms Semantic &amp; Exact Cache
              </h2>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono text-zinc-500">
              <span>SCROLL TO EXPLORE STAGES</span>
              <div className="w-16 h-1 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="bg-[#ec4899] h-full transition-all duration-75"
                  style={{ width: `${scrollProgress * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Horizontally sliding cards track */}
          <div className="max-w-7xl mx-auto w-full overflow-hidden">
            <div
              className="flex gap-6 transition-transform duration-75 ease-out"
              style={{
                transform: `translateX(-${scrollProgress * 65}%)`,
              }}
            >
              {/* Card 1: L1 Semantic Cache */}
              <div className="w-[85vw] sm:w-[480px] shrink-0 p-8 rounded-3xl bg-[#0c0d12] border border-white/10 hover:border-pink-500/30 transition-all space-y-6 shadow-2xl relative overflow-hidden group">
                <div className="w-10 h-10 rounded-2xl bg-pink-500/10 border border-pink-500/20 text-[#ec4899] flex items-center justify-center">
                  <Zap size={20} />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white tracking-tight">
                    L1 Semantic Memory
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
                    Evaluates cosine distance between incoming prompts and previously synthesized answers. Instant &lt;15ms delivery for 0 token cost.
                  </p>
                </div>

                {/* Radar / Distance Graphic */}
                <div className="p-4 rounded-2xl bg-[#07080b] border border-white/[0.06] flex items-center justify-between text-xs font-mono">
                  <div className="space-y-1">
                    <span className="text-[10px] text-zinc-500 block">SIMILARITY THRESHOLD</span>
                    <span className="text-[#ec4899] font-bold">COSINE ≥ 0.95</span>
                  </div>
                  <div className="w-12 h-12 rounded-full border border-pink-500/30 flex items-center justify-center relative">
                    <div className="w-6 h-6 rounded-full bg-pink-500/20 animate-ping absolute" />
                    <div className="w-2.5 h-2.5 rounded-full bg-[#ec4899]" />
                  </div>
                  <div className="space-y-1 text-right">
                    <span className="text-[10px] text-zinc-500 block">RESPONSE TIME</span>
                    <span className="text-emerald-400 font-bold">12.4ms</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Query Deduplication */}
              <div className="w-[85vw] sm:w-[480px] shrink-0 p-8 rounded-3xl bg-[#0c0d12] border border-white/10 hover:border-pink-500/30 transition-all space-y-6 shadow-2xl relative overflow-hidden group">
                <div className="w-10 h-10 rounded-2xl bg-pink-500/10 border border-pink-500/20 text-[#ec4899] flex items-center justify-center">
                  <Layers size={20} />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white tracking-tight">
                    Query Deduplication
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
                    Identical customer inquiries across your web app bypass redundant vector search passes, cutting model compute costs by over 80%.
                  </p>
                </div>

                {/* Telemetry Pills */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
                  <div className="p-3 rounded-xl bg-[#07080b] border border-white/[0.06]">
                    <span className="text-[9px] text-zinc-500 block">CPU QUEUE</span>
                    <span className="text-white font-bold">0ms</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#07080b] border border-pink-500/20">
                    <span className="text-[9px] text-zinc-500 block">TOKENS SAVED</span>
                    <span className="text-[#ec4899] font-bold">98.4%</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#07080b] border border-white/[0.06]">
                    <span className="text-[9px] text-zinc-500 block">HIT RATIO</span>
                    <span className="text-emerald-400 font-bold">94.2%</span>
                  </div>
                </div>
              </div>

              {/* Card 3: L2 Redis Exact Match */}
              <div className="w-[85vw] sm:w-[480px] shrink-0 p-8 rounded-3xl bg-[#0c0d12] border border-white/10 hover:border-pink-500/30 transition-all space-y-6 shadow-2xl relative overflow-hidden group">
                <div className="w-10 h-10 rounded-2xl bg-pink-500/10 border border-pink-500/20 text-[#ec4899] flex items-center justify-center">
                  <Database size={20} />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white tracking-tight">
                    L2 Redis Multi-Tenant Partition
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
                    Persistent key-value caching partitioned by tenant UUID. Zero cross-company key collision or cache pollution.
                  </p>
                </div>

                {/* Key-Value visual */}
                <div className="p-4 rounded-2xl bg-[#07080b] border border-white/[0.06] space-y-2 text-xs font-mono">
                  <div className="flex justify-between text-zinc-400">
                    <span>KEY: <strong className="text-white">zenith:cache:84a2</strong></span>
                    <span className="text-[#ec4899]">TTL 86400s</span>
                  </div>
                  <div className="p-2 rounded bg-zinc-900/60 text-[10px] text-zinc-300 truncate">
                    PAYLOAD: {"{\"grounded\": true, \"citations\": 2, \"tokens\": 0}"}
                  </div>
                </div>
              </div>

              {/* Card 4: Deep Vector Grounding */}
              <div className="w-[85vw] sm:w-[480px] shrink-0 p-8 rounded-3xl bg-[#0c0d12] border border-white/10 hover:border-pink-500/30 transition-all space-y-6 shadow-2xl relative overflow-hidden group">
                <div className="w-10 h-10 rounded-2xl bg-pink-500/10 border border-pink-500/20 text-[#ec4899] flex items-center justify-center">
                  <Bot size={20} />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white tracking-tight">
                    Novel Query Grounding
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
                    When cache misses occur, the pipeline triggers dense BGE-M3 (1024-dim) vector retrieval + BM25 reciprocal reranking.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#07080b] border border-white/[0.06] flex items-center justify-between text-xs font-mono">
                  <span className="text-zinc-400">Qdrant Vector Cluster</span>
                  <span className="text-emerald-400 font-bold">100% Grounded</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. Flow & Infrastructure Architecture Tree (Image 3 Style) ── */}
      <section id="flow" className="py-28 px-6 lg:px-12 max-w-7xl mx-auto relative z-10">
        <div className="text-center space-y-3 mb-16 max-w-2xl mx-auto">
          <div className="flex items-center justify-center gap-2 text-xs font-mono text-[#ec4899]">
            <span>—</span>
            <span>END-TO-END DATA FLOW</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Distributed System Architecture
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            Ingestion, vector transformation, multi-tenant partitioning, and agent delivery mapped in real time.
          </p>
        </div>

        {/* Tree Flow Visual Container */}
        <div className="rounded-3xl border border-white/10 bg-[#0c0d12] p-8 lg:p-14 relative overflow-hidden shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Inputs Column */}
            <div className="lg:col-span-3 space-y-3 font-mono text-xs">
              {[
                { title: "Manuals & PDFs", icon: FileText },
                { title: "SQL & Postgres", icon: Database },
                { title: "API Gateway", icon: Server },
                { title: "Neural Ingestion", icon: Cpu },
                { title: "Tenant Stream", icon: ShieldCheck },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-[#07080b] border border-white/[0.08] hover:border-pink-500/40 text-zinc-300 hover:text-white transition-all flex items-center justify-between group cursor-default"
                >
                  <div className="flex items-center gap-3">
                    <item.icon size={15} className="text-[#ec4899]" />
                    <span className="text-[11px] font-semibold">{item.title}</span>
                  </div>
                  <div className="w-1.5 h-1.5 rounded-full bg-zinc-700 group-hover:bg-[#ec4899] transition-colors" />
                </div>
              ))}
            </div>

            {/* Center Core Engine (Ingestion ➔ Cluster ➔ Orchestrator) */}
            <div className="lg:col-span-6 flex flex-col sm:flex-row items-center justify-center gap-3 relative py-6">
              {/* Box 1: Fortuna Ingest */}
              <div className="p-5 rounded-2xl bg-[#07080b] border border-white/10 text-center space-y-2 w-32 shadow-xl">
                <div className="w-8 h-8 rounded-xl bg-pink-500/10 border border-pink-500/30 text-[#ec4899] flex items-center justify-center mx-auto font-bold text-xs">
                  PF
                </div>
                <div className="font-mono text-[10px] font-bold text-white uppercase">INGESTION</div>
              </div>

              {/* Box 2: Models & Clusters Hub */}
              <div className="p-4 rounded-2xl bg-[#07080b] border border-pink-500/30 shadow-[0_0_25px_rgba(236,72,153,0.15)] flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-zinc-900 border border-white/10 text-zinc-300" title="BGE-M3 Dense Embedding">
                  <Cpu size={16} className="text-[#ec4899]" />
                </div>
                <div className="p-2.5 rounded-xl bg-zinc-900 border border-white/10 text-zinc-300" title="Qdrant Vector DB">
                  <Database size={16} className="text-[#ec4899]" />
                </div>
                <div className="p-2.5 rounded-xl bg-zinc-900 border border-white/10 text-zinc-300" title="LLM Router">
                  <Sparkles size={16} className="text-[#ec4899]" />
                </div>
              </div>

              {/* Box 3: Fortuna Orchestrator */}
              <div className="p-5 rounded-2xl bg-[#07080b] border border-white/10 text-center space-y-2 w-32 shadow-xl">
                <div className="w-8 h-8 rounded-xl bg-pink-500/10 border border-pink-500/30 text-[#ec4899] flex items-center justify-center mx-auto font-bold text-xs">
                  PF
                </div>
                <div className="font-mono text-[10px] font-bold text-white uppercase">ORCHESTRATOR</div>
              </div>
            </div>

            {/* Right Output Agents Column */}
            <div className="lg:col-span-3 space-y-3 font-mono text-xs">
              {[
                { title: "Customer Care Agent", icon: Bot },
                { title: "Internal Operations AI", icon: Activity },
                { title: "REST / SSE Stream", icon: Radio },
                { title: "WebSocket Hotline", icon: Headphones },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-[#07080b] border border-white/[0.08] hover:border-pink-500/40 text-zinc-300 hover:text-white transition-all flex items-center justify-between group cursor-default"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-zinc-700 group-hover:bg-[#ec4899] transition-colors" />
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-semibold">{item.title}</span>
                    <item.icon size={15} className="text-[#ec4899]" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/[0.06] flex flex-wrap items-center justify-between text-xs font-mono text-zinc-500">
            <span>NEON POSTGRESQL + QDRANT CLUSTER</span>
            <span className="text-[#ec4899]">SUB-15MS ROUNDTRIP LATENCY</span>
          </div>
        </div>
      </section>

      {/* ── 5. Pricing Preview Section (Concise & Minimal) ── */}
      <section className="py-20 px-6 lg:px-12 max-w-7xl mx-auto relative z-10 border-t border-white/[0.05]">
        <div className="text-center space-y-3 mb-12">
          <div className="flex items-center justify-center gap-2 text-xs font-mono text-[#ec4899]">
            <span>—</span>
            <span>SUBSCRIPTION TIERS</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Transparent, Predictable Compute
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              name: "Free Exploration",
              price: "$0",
              period: "/mo",
              queries: "100 queries/mo",
              tokens: "50k tokens",
              features: "Default Assigned Agent · Strict Data Grounding",
            },
            {
              name: "Starter Tier",
              price: "$29",
              period: "/mo",
              queries: "5,000 queries/mo",
              tokens: "1M tokens",
              features: "1 Dedicated Knowledge Base · Dense Search",
            },
            {
              name: "Pro Intelligence",
              price: "$99",
              period: "/mo",
              recommended: true,
              queries: "50,000 queries/mo",
              tokens: "10M tokens",
              features: "Hybrid RAG · Sub-15ms L1/L2 Caching · Priority WS",
            },
            {
              name: "Enterprise Dedicated",
              price: "$299",
              period: "/mo",
              queries: "500,000 queries/mo",
              tokens: "100M tokens",
              features: "Cross-Encoder Reranking · 24/7 Engineer Hotline",
            },
          ].map((tier, idx) => (
            <div
              key={idx}
              className={cn(
                "p-6 rounded-3xl border flex flex-col justify-between space-y-6 transition-all relative overflow-hidden",
                tier.recommended
                  ? "bg-[#0f1017] border-pink-500/50 shadow-[0_0_30px_rgba(236,72,153,0.12)]"
                  : "bg-[#0c0d12] border-white/10"
              )}
            >
              {tier.recommended && (
                <div className="absolute top-4 right-4">
                  <span className="px-2 py-0.5 rounded text-[8px] font-bold bg-[#ec4899] text-white uppercase font-mono">
                    RECOMMENDED
                  </span>
                </div>
              )}

              <div className="space-y-3">
                <h3 className="text-base font-bold text-white font-mono">{tier.name}</h3>
                <div className="flex items-baseline gap-1 font-mono">
                  <span className="text-3xl font-extrabold text-white">{tier.price}</span>
                  <span className="text-xs text-zinc-500">{tier.period}</span>
                </div>
                <div className="space-y-1.5 pt-3 border-t border-white/[0.06] text-xs text-zinc-300 font-mono">
                  <div className="text-[#ec4899] font-semibold">{tier.queries}</div>
                  <div className="text-zinc-400">{tier.tokens}</div>
                  <div className="text-zinc-500 text-[11px] font-sans leading-tight pt-1">{tier.features}</div>
                </div>
              </div>

              <button
                onClick={() => onOpenAuth("signup")}
                className={cn(
                  "w-full py-2.5 rounded-xl font-semibold text-xs transition-all cursor-pointer font-mono",
                  tier.recommended
                    ? "bg-white hover:bg-zinc-200 text-[#07080b]"
                    : "bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-white"
                )}
              >
                Select Tier
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ── 6. Final Dramatic CTA & Giant Typographic Footer (Image 4 Style) ── */}
      <footer className="relative z-10 pt-28 pb-0 overflow-hidden border-t border-white/[0.06] bg-[#07080b]">
        {/* Floating orbital node */}
        <div className="absolute top-12 left-16 pointer-events-none hidden md:flex items-center justify-center">
          <div className="w-7 h-7 rounded-full border border-pink-500/25 flex items-center justify-center animate-pulse">
            <div className="w-2 h-2 rounded-full bg-[#ec4899]" />
          </div>
        </div>

        {/* Center CTA Block */}
        <div className="max-w-2xl mx-auto text-center space-y-6 px-6">
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed font-sans">
            Every millisecond of latency is a lost customer. Give your team the isolated, grounded AI infrastructure to act before it costs you.
          </p>

          <div>
            <button
              onClick={onLaunchConsole}
              className="px-8 py-3.5 rounded-xl bg-white hover:bg-zinc-200 text-[#07080b] font-bold text-xs transition-all shadow-[0_0_25px_rgba(255,255,255,0.25)] cursor-pointer font-mono"
            >
              Deploy Console →
            </button>
          </div>
        </div>

        {/* Secondary Links Row & Copyright */}
        <div className="max-w-7xl mx-auto px-6 lg:px-12 pt-20 pb-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs font-mono text-zinc-400">
          <div className="flex flex-wrap items-center gap-6">
            <a href="#flow" className="hover:text-white transition-colors">
              <span className="text-[#ec4899] mr-1">—</span>Architecture
            </a>
            <a href="#flow" className="hover:text-white transition-colors">
              <span className="text-[#ec4899] mr-1">—</span>Data Flow
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              <span className="text-[#ec4899] mr-1">—</span>Pricing
            </a>
            <button onClick={onLaunchConsole} className="hover:text-white transition-colors cursor-pointer">
              <span className="text-[#ec4899] mr-1">—</span>Console
            </button>
          </div>

          <div className="text-zinc-600 text-[11px]">
            © 2026 Pars Fortuna, Inc. All rights reserved.
          </div>
        </div>

        {/* GIANT EDGE-TO-EDGE "FORTUNA" TYPOGRAPHY (Image 4 style) */}
        <div className="w-full flex justify-center items-end select-none pointer-events-none overflow-hidden pt-4">
          <span className="text-[17vw] sm:text-[18vw] lg:text-[19vw] font-black tracking-tight leading-[0.82] text-transparent bg-clip-text bg-gradient-to-b from-white via-zinc-200 to-zinc-800/20 uppercase font-sans">
            FORTUNA
          </span>
        </div>
      </footer>
    </div>
  );
}
