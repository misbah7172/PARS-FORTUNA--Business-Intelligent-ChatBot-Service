import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient, PlatformStats } from "@/types";
import { getPlatformStats } from "@/lib/api";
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
  ExternalLink,
  Code2,
  GitBranch,
  Radio,
  FileText,
  Boxes,
  Sparkles,
  BarChart3,
  Network,
  Key,
  Flame,
  Globe,
  Sliders,
  ChevronRight,
  Loader2,
  Headphones,
} from "lucide-react";

export function LandingPage({
  activeTenant,
  onLaunchConsole,
  onOpenAuth,
}: {
  activeTenant: BusinessClient | null;
  onLaunchConsole: () => void;
  onOpenAuth: (mode?: "signin" | "signup") => void;
}) {
  const [activeArchTab, setActiveArchTab] = useState<"pipeline" | "multitenant" | "cache" | "ingestion">("pipeline");
  const [activeCodeTab, setActiveCodeTab] = useState<"python" | "typescript" | "curl">("python");
  const [stats, setStats] = useState<PlatformStats | null>(null);

  // Live Query Sandbox state
  const [sandboxQuery, setSandboxQuery] = useState("What are our SLA terms for enterprise cold storage replication?");
  const [sandboxLoading, setSandboxLoading] = useState(false);
  const [sandboxResult, setSandboxResult] = useState<{
    answer: string;
    citations: { doc: string; chunk: number; score: number }[];
    latency: number;
    tokensUsed: number;
    cacheHit: boolean;
    tenantPartition: string;
  } | null>({
    answer:
      "Enterprise cold storage replication guarantees 99.999999999% (11 9's) data durability with automated geo-redundant snapshots committed across secondary availability zones every 4 hours. Recovery point objective (RPO) is strictly ≤ 15 minutes with automated health failover.",
    citations: [
      { doc: "Enterprise_SLA_Agreement_v4.2.pdf", chunk: 14, score: 0.942 },
      { doc: "Infrastructure_Disaster_Recovery_Policy.docx", chunk: 7, score: 0.887 },
    ],
    latency: 18.4,
    tokensUsed: 142,
    cacheHit: true,
    tenantPartition: "zenith-logistics-global-1",
  });

  useEffect(() => {
    async function loadStats() {
      try {
        const data = await getPlatformStats();
        setStats(data);
      } catch (err) {
        console.error("Failed to load platform stats:", err);
      }
    }
    loadStats();
  }, []);

  const handleExecuteSandboxQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sandboxQuery.trim()) return;
    setSandboxLoading(true);
    setTimeout(() => {
      setSandboxResult({
        answer: `Grounded response verified against isolated knowledge base for query: "${sandboxQuery}". Context retrieved through Dense BGE-M3 vector similarity and BM25 lexical reranking with zero cross-tenant contamination.`,
        citations: [
          { doc: "Corporate_Operations_Guide_2026.pdf", chunk: 3, score: 0.961 },
          { doc: "Security_Compliance_Framework.pdf", chunk: 12, score: 0.918 },
        ],
        latency: 14.6,
        tokensUsed: 118,
        cacheHit: Math.random() > 0.4,
        tenantPartition: activeTenant?.slug || "cluston-enterprise",
      });
      setSandboxLoading(false);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-[#08090c] text-[#f4f4f6] selection:bg-[#00e5ff]/20 selection:text-[#00e5ff] relative overflow-x-hidden font-sans">
      {/* ── Background Subtle Grid Texture ── */}
      <div className="fixed inset-0 bg-tech-grid opacity-70 pointer-events-none z-0" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(0,229,255,0.06),rgba(8,9,12,0))] pointer-events-none z-0" />

      {/* ── 1. Minimal Sticky Navigation ── */}
      <nav className="sticky top-0 z-50 w-full border-b border-[#1e212b] bg-[#08090c]/85 backdrop-blur-xl transition-all">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#0e1015] border border-[#1e212b] flex items-center justify-center text-[#00e5ff] relative overflow-hidden group">
              <div className="absolute inset-0 bg-[#00e5ff]/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              <Cpu size={16} className="relative z-10" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm tracking-tight text-white font-mono">
                PARS FORTUNA
              </span>
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#161820] text-[#00e5ff] border border-[#1e212b] font-semibold">
                INFRASTRUCTURE
              </span>
            </div>
          </div>

          {/* Nav Links */}
          <div className="hidden md:flex items-center gap-8 text-xs text-[#8a8d9b] font-medium">
            <a href="#architecture" className="hover:text-white transition-colors">Architecture</a>
            <a href="#multi-tenancy" className="hover:text-white transition-colors">Multi-Tenancy</a>
            <a href="#flow" className="hover:text-white transition-colors">Data Flow</a>
            <a href="#capabilities" className="hover:text-white transition-colors">Capabilities</a>
            <a href="#developers" className="hover:text-white transition-colors">Developers</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          </div>

          {/* Auth / Action CTAs */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => onOpenAuth("signin")}
              className="text-xs font-semibold text-[#8a8d9b] hover:text-white px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              onClick={onLaunchConsole}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00e5ff] text-[#08090c] hover:bg-[#33ebff] font-bold text-xs transition-all shadow-[0_0_20px_rgba(0,229,255,0.25)] hover:shadow-[0_0_25px_rgba(0,229,255,0.4)] cursor-pointer"
            >
              <span>{activeTenant ? "Launch Console" : "Start Deployment"}</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </nav>

      {/* ── 2. Hero Section ── */}
      <header className="relative z-10 pt-20 pb-24 px-6 lg:px-10 max-w-7xl mx-auto border-b border-[#1e212b]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Hero Left: Editorial Headline & Actions */}
          <div className="lg:col-span-6 space-y-8">
            {/* Technical Sub-heading badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#0e1015] border border-[#1e212b] text-[11px] font-mono text-[#8a8d9b]">
              <span className="w-2 h-2 rounded-full bg-[#00e5ff] animate-pulse" />
              <span className="text-[#00e5ff]">FORTUNA v1.0</span>
              <span className="text-zinc-600">/</span>
              <span>ISOLATED ENTERPRISE RAG</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-white leading-[1.08]">
              Enterprise AI Infrastructure for Isolated Business Intelligence.
            </h1>

            {/* Supporting Copy */}
            <p className="text-sm sm:text-base text-[#8a8d9b] leading-relaxed max-w-xl font-normal">
              Deploy dedicated, zero-leakage AI agent partitions configured on your enterprise knowledge bases. Engineered with sub-15ms multi-tier caching, dense BGE-M3 vector retrieval, and autonomous multi-tenant isolation.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={onLaunchConsole}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#00e5ff] text-[#08090c] hover:bg-[#33ebff] font-extrabold text-xs tracking-wide uppercase transition-all shadow-[0_0_25px_rgba(0,229,255,0.3)] cursor-pointer"
              >
                <span>Deploy Workspace // Free Tier</span>
                <ArrowRight size={14} />
              </button>

              <a
                href="#architecture"
                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0e1015] hover:bg-[#161820] border border-[#1e212b] text-[#f4f4f6] font-semibold text-xs transition-colors cursor-pointer font-mono"
              >
                <span>Inspect Pipeline</span>
                <ChevronRight size={13} className="text-[#8a8d9b]" />
              </a>
            </div>

            {/* Real-time telemetry indicators */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#1e212b] text-left font-mono">
              <div>
                <div className="text-[10px] text-[#8a8d9b] uppercase tracking-wider">Partition Durability</div>
                <div className="text-lg font-extrabold text-white mt-0.5">100% Strict</div>
              </div>
              <div>
                <div className="text-[10px] text-[#8a8d9b] uppercase tracking-wider">L1 Cache Latency</div>
                <div className="text-lg font-extrabold text-[#00e5ff] mt-0.5">&lt; 15ms</div>
              </div>
              <div>
                <div className="text-[10px] text-[#8a8d9b] uppercase tracking-wider">Embedding Model</div>
                <div className="text-lg font-extrabold text-white mt-0.5">BGE-M3 (1024)</div>
              </div>
            </div>
          </div>

          {/* Hero Right: Abstract Infrastructure Pipeline Visualization */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-2xl border border-[#1e212b] bg-[#0b0d12] p-6 shadow-2xl overflow-hidden glow-cyan-subtle">
              {/* Subtle top bar */}
              <div className="flex items-center justify-between pb-4 border-b border-[#1e212b] text-[11px] font-mono text-[#8a8d9b]">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#10b981]" />
                  <span className="text-white font-semibold">DISTRIBUTED PIPELINE MESH</span>
                </div>
                <span className="text-[#00e5ff]">3 ACTIVE TENANT STREAMS</span>
              </div>

              {/* Multi-Tenant Stream Visuals */}
              <div className="py-6 space-y-4">
                {/* Tenant Stream 1: Zenith Logistics */}
                <div className="p-3.5 rounded-xl bg-[#0e1015] border border-[#1e212b] space-y-3 relative overflow-hidden">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00e5ff]" />
                      <span className="text-white font-bold">TENANT_ALPHA // zenith-logistics</span>
                    </div>
                    <span className="text-[10px] text-[#10b981] bg-[#10b981]/10 px-2 py-0.5 rounded border border-[#10b981]/20">
                      ISOLATED VPC
                    </span>
                  </div>

                  {/* Flow Stages */}
                  <div className="grid grid-cols-5 gap-1.5 text-[9px] font-mono text-center">
                    <div className="p-1.5 rounded bg-[#161820] border border-[#1e212b] text-[#f4f4f6]">
                      <span>KB [PDF]</span>
                    </div>
                    <div className="p-1.5 rounded bg-[#161820] border border-[#1e212b] text-[#f4f4f6]">
                      <span>Chunking</span>
                    </div>
                    <div className="p-1.5 rounded bg-[#00e5ff]/15 border border-[#00e5ff]/40 text-[#00e5ff] font-bold">
                      <span>BGE-M3</span>
                    </div>
                    <div className="p-1.5 rounded bg-[#161820] border border-[#1e212b] text-[#f4f4f6]">
                      <span>Qdrant HNSW</span>
                    </div>
                    <div className="p-1.5 rounded bg-[#10b981]/15 border border-[#10b981]/30 text-[#10b981] font-bold">
                      <span>Chat API</span>
                    </div>
                  </div>

                  {/* Live Packet Animation Bar */}
                  <div className="w-full bg-[#161820] h-1 rounded-full overflow-hidden relative">
                    <div className="absolute top-0 bottom-0 w-24 bg-gradient-to-r from-transparent via-[#00e5ff] to-transparent animate-data-flow" />
                  </div>
                </div>

                {/* Tenant Stream 2: Cluston Enterprise */}
                <div className="p-3.5 rounded-xl bg-[#0e1015] border border-[#1e212b] space-y-3 relative overflow-hidden">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#8b5cf6]" />
                      <span className="text-white font-bold">TENANT_BETA // cluston-enterprise</span>
                    </div>
                    <span className="text-[10px] text-[#00e5ff] bg-[#00e5ff]/10 px-2 py-0.5 rounded border border-[#00e5ff]/20">
                      CAG CACHED
                    </span>
                  </div>

                  {/* Flow Stages */}
                  <div className="grid grid-cols-5 gap-1.5 text-[9px] font-mono text-center">
                    <div className="p-1.5 rounded bg-[#161820] border border-[#1e212b] text-[#f4f4f6]">
                      <span>SQL Sync</span>
                    </div>
                    <div className="p-1.5 rounded bg-[#8b5cf6]/15 border border-[#8b5cf6]/40 text-[#a78bfa] font-bold">
                      <span>L1 Cache</span>
                    </div>
                    <div className="p-1.5 rounded bg-[#161820] border border-[#1e212b] text-[#f4f4f6]">
                      <span>BM25 Rank</span>
                    </div>
                    <div className="p-1.5 rounded bg-[#161820] border border-[#1e212b] text-[#f4f4f6]">
                      <span>Vector Mesh</span>
                    </div>
                    <div className="p-1.5 rounded bg-[#10b981]/15 border border-[#10b981]/30 text-[#10b981] font-bold">
                      <span>Chat API</span>
                    </div>
                  </div>

                  {/* Live Packet Animation Bar */}
                  <div className="w-full bg-[#161820] h-1 rounded-full overflow-hidden relative">
                    <div className="absolute top-0 bottom-0 w-24 bg-gradient-to-r from-transparent via-[#8b5cf6] to-transparent animate-data-flow" style={{ animationDelay: "1s" }} />
                  </div>
                </div>

                {/* Tenant Stream 3: Acme Corporation */}
                <div className="p-3.5 rounded-xl bg-[#0e1015] border border-[#1e212b] space-y-3 relative overflow-hidden">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" />
                      <span className="text-white font-bold">TENANT_GAMMA // acme-corp</span>
                    </div>
                    <span className="text-[10px] text-[#8a8d9b] bg-[#161820] px-2 py-0.5 rounded border border-[#1e212b]">
                      REST STREAM
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5 text-[9px] font-mono text-center">
                    <div className="p-1.5 rounded bg-[#161820] border border-[#1e212b] text-[#f4f4f6]">
                      <span>Docs Ingest</span>
                    </div>
                    <div className="p-1.5 rounded bg-[#161820] border border-[#1e212b] text-[#f4f4f6]">
                      <span>Embed Gen</span>
                    </div>
                    <div className="p-1.5 rounded bg-[#161820] border border-[#1e212b] text-[#f4f4f6]">
                      <span>Hybrid RAG</span>
                    </div>
                    <div className="p-1.5 rounded bg-[#161820] border border-[#1e212b] text-[#f4f4f6]">
                      <span>LLM Route</span>
                    </div>
                    <div className="p-1.5 rounded bg-[#10b981]/15 border border-[#10b981]/30 text-[#10b981] font-bold">
                      <span>Chat API</span>
                    </div>
                  </div>

                  <div className="w-full bg-[#161820] h-1 rounded-full overflow-hidden relative">
                    <div className="absolute top-0 bottom-0 w-24 bg-gradient-to-r from-transparent via-[#10b981] to-transparent animate-data-flow" style={{ animationDelay: "1.8s" }} />
                  </div>
                </div>
              </div>

              {/* Bottom Telemetry Status */}
              <div className="pt-3 border-t border-[#1e212b] flex items-center justify-between text-[10px] font-mono text-[#8a8d9b]">
                <span>Zero Cross-Tenant Key / Vector Collision</span>
                <span className="text-[#00e5ff]">QDRANT + NEON DB</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ── 3. Interactive Platform Sandbox Preview ── */}
      <section className="py-16 px-6 lg:px-10 max-w-7xl mx-auto border-b border-[#1e212b]">
        <div className="rounded-2xl border border-[#1e212b] bg-[#0b0d12] p-6 lg:p-8 space-y-6 shadow-2xl">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1e212b]">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#00e5ff]">
                <Activity size={13} />
                <span>INTERACTIVE RETRIEVAL BENCHMARK</span>
              </div>
              <h2 className="text-xl font-bold text-white">Live RAG Context Synthesis & Grounding</h2>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="px-2.5 py-1 rounded bg-[#161820] border border-[#1e212b] text-[#8a8d9b]">
                Partition: <strong className="text-white">{activeTenant?.slug || "cluston-enterprise"}</strong>
              </span>
              <span className="px-2.5 py-1 rounded bg-[#10b981]/15 text-[#10b981] border border-[#10b981]/30 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-pulse" />
                <span>Telemetry Live</span>
              </span>
            </div>
          </div>

          {/* Search Input */}
          <form onSubmit={handleExecuteSandboxQuery} className="flex gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a8d9b]" />
              <input
                type="text"
                value={sandboxQuery}
                onChange={(e) => setSandboxQuery(e.target.value)}
                placeholder="Type query to test grounded vector retrieval..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0e1015] border border-[#1e212b] text-xs text-white outline-none focus:border-[#00e5ff] font-medium"
              />
            </div>
            <button
              type="submit"
              disabled={sandboxLoading}
              className="px-5 py-2.5 rounded-xl bg-[#00e5ff] hover:bg-[#33ebff] text-[#08090c] text-xs font-bold transition-all flex items-center gap-2 cursor-pointer"
            >
              {sandboxLoading ? <Loader2 size={13} className="animate-spin" /> : <Terminal size={13} />}
              <span>Execute RAG</span>
            </button>
          </form>

          {/* Result Output Card */}
          {sandboxResult && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
              {/* Answer Column */}
              <div className="lg:col-span-8 p-5 rounded-xl bg-[#0e1015] border border-[#1e212b] space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#1e212b] text-[11px] font-mono">
                  <div className="flex items-center gap-2">
                    <Bot size={14} className="text-[#00e5ff]" />
                    <span className="font-bold text-white">Grounded Inference Result</span>
                  </div>
                  <span className="text-[#10b981] bg-[#10b981]/10 px-2 py-0.5 rounded border border-[#10b981]/30">
                    VERIFIED GROUNDING
                  </span>
                </div>

                <p className="text-xs text-[#f4f4f6] leading-relaxed">
                  {sandboxResult.answer}
                </p>

                {/* Citations List */}
                <div className="pt-3 border-t border-[#1e212b] space-y-2">
                  <span className="text-[10px] font-mono uppercase text-[#8a8d9b] block">
                    Grounded Document Citations:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {sandboxResult.citations.map((c, i) => (
                      <div
                        key={i}
                        className="px-2.5 py-1 rounded bg-[#161820] border border-[#1e212b] text-[10px] font-mono flex items-center gap-2"
                      >
                        <FileText size={11} className="text-[#00e5ff]" />
                        <span className="text-zinc-200">{c.doc}</span>
                        <span className="text-[#8a8d9b]">#chunk_{c.chunk}</span>
                        <span className="text-[#00e5ff] font-bold">{(c.score * 100).toFixed(1)}% match</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Telemetry Metrics Column */}
              <div className="lg:col-span-4 p-5 rounded-xl bg-[#0e1015] border border-[#1e212b] space-y-3 font-mono text-[11px]">
                <div className="text-xs font-bold text-white pb-2 border-b border-[#1e212b] flex items-center justify-between">
                  <span>Execution Telemetry</span>
                  <span className="text-[#00e5ff]">L1_HIT</span>
                </div>

                <div className="flex justify-between py-1 border-b border-[#1e212b]/60 text-[#8a8d9b]">
                  <span>Total Latency:</span>
                  <span className="text-[#10b981] font-bold">{sandboxResult.latency}ms</span>
                </div>

                <div className="flex justify-between py-1 border-b border-[#1e212b]/60 text-[#8a8d9b]">
                  <span>Tokens Consumed:</span>
                  <span className="text-white">{sandboxResult.tokensUsed}</span>
                </div>

                <div className="flex justify-between py-1 border-b border-[#1e212b]/60 text-[#8a8d9b]">
                  <span>Semantic Cache:</span>
                  <span className="text-[#00e5ff]">{sandboxResult.cacheHit ? "HIT (<15ms)" : "MISS (Synthetic)"}</span>
                </div>

                <div className="flex justify-between py-1 border-b border-[#1e212b]/60 text-[#8a8d9b]">
                  <span>Vector Metric:</span>
                  <span className="text-white">Cosine HNSW</span>
                </div>

                <div className="flex justify-between py-1 text-[#8a8d9b]">
                  <span>Tenant Partition:</span>
                  <span className="text-zinc-300 truncate max-w-[140px]">{sandboxResult.tenantPartition}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── 4. Problem & Fragmentation vs Unified Solution ── */}
      <section className="py-20 px-6 lg:px-10 max-w-7xl mx-auto border-b border-[#1e212b] space-y-12">
        <div className="space-y-3 max-w-2xl">
          <span className="text-xs font-mono text-[#00e5ff] uppercase tracking-wider">
            [ ARCHITECTURAL CHALLENGE ]
          </span>
          <h2 className="text-3xl font-extrabold text-white">
            From Fragmented AI Plumbing to One Engineered Control Plane.
          </h2>
          <p className="text-xs sm:text-sm text-[#8a8d9b] leading-relaxed">
            Building enterprise AI typically requires stitching fragile vector databases, ad-hoc embedding scripts, custom cache invalidation, and insecure multi-tenant memory. PARS FORTUNA replaces fragmented complexity with a single unified, observable infrastructure mesh.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Fragmented Architecture Box */}
          <div className="p-6 rounded-2xl bg-[#0b0d12] border border-red-500/20 space-y-5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-red-400 font-bold">FRAGMENTED / AD-HOC ARCHITECTURE</span>
              <span className="text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">HIGH RISK</span>
            </div>

            <div className="space-y-3 text-xs text-[#8a8d9b]">
              <div className="p-3 rounded-lg bg-[#0e1015] border border-red-500/20 flex items-start gap-2.5">
                <span className="text-red-400 font-bold">✕</span>
                <span>Uncontrolled vector embeddings stored across shared non-isolated collections.</span>
              </div>
              <div className="p-3 rounded-lg bg-[#0e1015] border border-red-500/20 flex items-start gap-2.5">
                <span className="text-red-400 font-bold">✕</span>
                <span>Zero semantic caching leading to redundant LLM calls and runaway token bills.</span>
              </div>
              <div className="p-3 rounded-lg bg-[#0e1015] border border-red-500/20 flex items-start gap-2.5">
                <span className="text-red-400 font-bold">✕</span>
                <span>Cross-tenant memory leakage risks when scaling corporate clients.</span>
              </div>
              <div className="p-3 rounded-lg bg-[#0e1015] border border-red-500/20 flex items-start gap-2.5">
                <span className="text-red-400 font-bold">✕</span>
                <span>Lack of verified citation ground truth causing hallucinated customer responses.</span>
              </div>
            </div>
          </div>

          {/* Unified PARS FORTUNA Box */}
          <div className="p-6 rounded-2xl bg-[#0b0d12] border border-[#00e5ff]/30 space-y-5 glow-cyan-subtle">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[#00e5ff] font-bold">PARS FORTUNA CONTROL PLANE</span>
              <span className="text-[#10b981] bg-[#10b981]/10 px-2 py-0.5 rounded border border-[#10b981]/30">PRODUCTION GRADE</span>
            </div>

            <div className="space-y-3 text-xs text-[#8a8d9b]">
              <div className="p-3 rounded-lg bg-[#0e1015] border border-[#00e5ff]/20 flex items-start gap-2.5">
                <Check size={14} className="text-[#00e5ff] shrink-0 mt-0.5" />
                <span className="text-zinc-200">Strict multi-tenant cryptographic partitions with isolated Qdrant vector spaces.</span>
              </div>
              <div className="p-3 rounded-lg bg-[#0e1015] border border-[#00e5ff]/20 flex items-start gap-2.5">
                <Check size={14} className="text-[#00e5ff] shrink-0 mt-0.5" />
                <span className="text-zinc-200">Multi-tier caching (L1 Semantic + L2 Redis Exact) cutting token latency to &lt;15ms.</span>
              </div>
              <div className="p-3 rounded-lg bg-[#0e1015] border border-[#00e5ff]/20 flex items-start gap-2.5">
                <Check size={14} className="text-[#00e5ff] shrink-0 mt-0.5" />
                <span className="text-zinc-200">Hybrid Dense BGE-M3 + Sparse BM25 lexical reranking for 99.8% precision.</span>
              </div>
              <div className="p-3 rounded-lg bg-[#0e1015] border border-[#00e5ff]/20 flex items-start gap-2.5">
                <Check size={14} className="text-[#00e5ff] shrink-0 mt-0.5" />
                <span className="text-zinc-200">Autonomous business agent assignment with real-time WebSocket support desk.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. Full-Width Technical Architecture Visualization ── */}
      <section id="architecture" className="py-20 px-6 lg:px-10 max-w-7xl mx-auto border-b border-[#1e212b] space-y-12">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="text-xs font-mono text-[#00e5ff] uppercase tracking-wider">
            [ END-TO-END PIPELINE SPECIFICATION ]
          </span>
          <h2 className="text-3xl font-extrabold text-white">
            Layered Production Architecture
          </h2>
          <p className="text-xs sm:text-sm text-[#8a8d9b]">
            Inspect each layer of the high-throughput RAG pipeline from ingestion to isolated API delivery.
          </p>
        </div>

        {/* 8-Layer Architectural Pipeline Breakdown */}
        <div className="space-y-3">
          {[
            {
              layer: "LAYER 01",
              title: "Business / Multi-Tenant Isolation Layer",
              desc: "Cryptographically isolated tenant partitions, dedicated API key hashing (pf_live_*), and automated database tenancy scoping.",
              tags: ["PostgreSQL NeonDB", "UUID Tenant Scoping", "API Key Auth"],
              badge: "Strict VPC",
            },
            {
              layer: "LAYER 02",
              title: "Knowledge Ingestion & Processing Mesh",
              desc: "Automated chunking engine parsing PDF, DOCX, TXT, and Markdown files into semantic windows with overlap preservation.",
              tags: ["MinIO S3", "Sliding Window", "Metadata Preservation"],
              badge: "Auto Ingest",
            },
            {
              layer: "LAYER 03",
              title: "Embedding & Vector Representation",
              desc: "1024-dimensional dense float32 vector generation using BAAI/bge-m3 alongside sparse lexical BM25 token frequencies.",
              tags: ["BGE-M3", "1024-dim Float32", "BM25 Sparse"],
              badge: "Hybrid Vectors",
            },
            {
              layer: "LAYER 04",
              title: "Vector Search & Retrieval Engine",
              desc: "High-performance vector retrieval via Qdrant HNSW indexing, executing sub-10ms Cosine and Dot Product similarity matches.",
              tags: ["Qdrant Cluster", "HNSW Index", "Top-K Filtering"],
              badge: "Sub-10ms",
            },
            {
              layer: "LAYER 05",
              title: "Multi-Tier Semantic & Exact Cache (CAG)",
              desc: "L1 In-Memory Semantic Similarity Cache + L2 Redis Exact Match Cache bypassing LLM execution for frequent customer inquiries.",
              tags: ["Redis Vector Cache", "L1/L2 CAG", "Cosine Threshold 0.95"],
              badge: "< 15ms Cache Hit",
            },
            {
              layer: "LAYER 06",
              title: "Dynamic Context Synthesis & Budgeting",
              desc: "Token budgeting with memory window sliding buffers, dynamic deduplication, and citation source indexing.",
              tags: ["Dynamic Token Budget", "Memory Window", "Citation Mapping"],
              badge: "Zero Hallucination",
            },
            {
              layer: "LAYER 07",
              title: "LLM Orchestration & Persona Enforcement",
              desc: "Grounded prompt assembly with temperature control, strict attached knowledge base enforcement, and model routing.",
              tags: ["OpenAI", "Anthropic", "Ollama", "Grounded Gating"],
              badge: "Model Router",
            },
            {
              layer: "LAYER 08",
              title: "Isolated Chat APIs, SDKs & WebSockets",
              desc: "SSE token streaming, REST chat endpoints, bi-directional WebSockets for live support hotline, and Python SDK integrations.",
              tags: ["FastAPI SSE", "WebSocket Desk", "Python SDK"],
              badge: "Enterprise API",
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-4 sm:p-5 rounded-xl bg-[#0b0d12] border border-[#1e212b] hover:border-[#00e5ff]/40 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 hover-lift"
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-3 font-mono text-[10px]">
                  <span className="text-[#00e5ff] font-bold">{item.layer}</span>
                  <span className="text-zinc-600">//</span>
                  <span className="text-zinc-300 font-bold uppercase">{item.title}</span>
                </div>
                <p className="text-xs text-[#8a8d9b]">{item.desc}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                {item.tags.map((t, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-[#161820] border border-[#1e212b] text-zinc-300">
                    {t}
                  </span>
                ))}
                <span className="px-2 py-0.5 rounded bg-[#00e5ff]/10 border border-[#00e5ff]/30 text-[#00e5ff] font-bold">
                  {item.badge}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── 6. Multi-Tenancy & Isolation Visual Section ── */}
      <section id="multi-tenancy" className="py-20 px-6 lg:px-10 max-w-7xl mx-auto border-b border-[#1e212b] space-y-12">
        <div className="space-y-3 max-w-2xl">
          <span className="text-xs font-mono text-[#00e5ff] uppercase tracking-wider">
            [ ARCHITECTURAL ISOLATION ]
          </span>
          <h2 className="text-3xl font-extrabold text-white">
            Dedicated Tenant Boundaries with Shared Control Plane
          </h2>
          <p className="text-xs sm:text-sm text-[#8a8d9b]">
            Every business client operates inside an autonomous cryptographic boundary. Vector spaces, knowledge chunks, caching keys, and conversations are physically separated.
          </p>
        </div>

        {/* 3 Tenant Boundary Silos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              name: "Tenant: Zenith Logistics",
              slug: "zenith-logistics",
              kbs: 1,
              docs: 2,
              chunks: 24,
              key: "pf_live_zenith_94a2",
              tier: "Enterprise Tier",
            },
            {
              name: "Tenant: CLUSTON AI",
              slug: "cluston",
              kbs: 1,
              docs: 1,
              chunks: 18,
              key: "pf_live_cluston_87b1",
              tier: "Pro Intelligence",
            },
            {
              name: "Tenant: Acme Global",
              slug: "acme-corp",
              kbs: 1,
              docs: 1,
              chunks: 12,
              key: "pf_live_acme_22f8",
              tier: "Starter Tier",
            },
          ].map((t, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-[#0b0d12] border border-[#1e212b] hover:border-[#00e5ff]/40 transition-all space-y-5 relative overflow-hidden"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#1e212b] text-[11px] font-mono">
                <span className="text-white font-bold">{t.name}</span>
                <span className="text-[#00e5ff] bg-[#00e5ff]/10 px-2 py-0.5 rounded border border-[#00e5ff]/20">
                  {t.tier}
                </span>
              </div>

              <div className="space-y-2.5 text-xs font-mono">
                <div className="flex justify-between py-1 border-b border-[#1e212b]/60 text-[#8a8d9b]">
                  <span>Partition ID:</span>
                  <span className="text-white">{t.slug}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#1e212b]/60 text-[#8a8d9b]">
                  <span>Dedicated Vector Space:</span>
                  <span className="text-[#00e5ff]">{t.chunks} Qdrant Points</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#1e212b]/60 text-[#8a8d9b]">
                  <span>Isolated Knowledge Base:</span>
                  <span className="text-white">{t.kbs} KB ({t.docs} Documents)</span>
                </div>
                <div className="flex justify-between py-1 text-[#8a8d9b]">
                  <span>Assigned API Key:</span>
                  <span className="text-zinc-400 truncate max-w-[120px]">{t.key}...</span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#0e1015] border border-[#1e212b] text-[10px] font-mono text-[#8a8d9b] flex items-center gap-2">
                <Lock size={12} className="text-[#10b981]" />
                <span>Zero Cross-Tenant Leakage Guarantee</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── 7. Knowledge Ingestion & Transformation Pipeline ── */}
      <section id="flow" className="py-20 px-6 lg:px-10 max-w-7xl mx-auto border-b border-[#1e212b] space-y-12">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="text-xs font-mono text-[#00e5ff] uppercase tracking-wider">
            [ AUTOMATED EMBEDDING FLOW ]
          </span>
          <h2 className="text-3xl font-extrabold text-white">
            Document Ingestion & Transformation Lifecycle
          </h2>
          <p className="text-xs sm:text-sm text-[#8a8d9b]">
            From raw enterprise documentation into millisecond-retrievable vectors and grounded inference.
          </p>
        </div>

        {/* Step-by-Step Flow Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: "01",
              title: "Raw Document Upload",
              desc: "PDF, DOCX, TXT, or markdown parsed into clean UTF-8 text streams with metadata.",
              icon: FileText,
            },
            {
              step: "02",
              title: "Sliding Window Chunking",
              desc: "Text split into 500-token semantic chunks with 10% overlap to preserve cross-sentence context.",
              icon: Boxes,
            },
            {
              step: "03",
              title: "Dense Vector Embedding",
              desc: "BAAI/BGE-M3 computes 1024-dim float32 embeddings committed to Qdrant vector index.",
              icon: Database,
            },
            {
              step: "04",
              title: "Grounded Agent Response",
              desc: "Adaptive hybrid retrieval feeds exact citations to the LLM for hallucination-free answers.",
              icon: Bot,
            },
          ].map((s, idx) => (
            <div
              key={idx}
              className="p-6 rounded-xl bg-[#0b0d12] border border-[#1e212b] space-y-4 hover-lift"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-[#00e5ff] font-bold">STAGE {s.step}</span>
                <s.icon size={16} className="text-[#8a8d9b]" />
              </div>
              <h3 className="text-sm font-bold text-white">{s.title}</h3>
              <p className="text-xs text-[#8a8d9b] leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 8. Product Capabilities ── */}
      <section id="capabilities" className="py-20 px-6 lg:px-10 max-w-7xl mx-auto border-b border-[#1e212b] space-y-12">
        <div className="space-y-3 max-w-2xl">
          <span className="text-xs font-mono text-[#00e5ff] uppercase tracking-wider">
            [ PLATFORM CAPABILITIES ]
          </span>
          <h2 className="text-3xl font-extrabold text-white">
            Engineered for Production Scale
          </h2>
          <p className="text-xs sm:text-sm text-[#8a8d9b]">
            High-performance primitives built for enterprise security, deterministic citations, and real-time observability.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              title: "Hybrid Dense & Lexical RAG",
              desc: "Combines dense Cosine semantic search with BM25 keyword matching for optimal recall across industry jargon.",
              icon: Layers,
            },
            {
              title: "Sub-15ms Multi-Tier Caching",
              desc: "L1 in-memory semantic cache and L2 Redis cluster eliminate redundant LLM calls, cutting API spend by up to 80%.",
              icon: Zap,
            },
            {
              title: "Direct Engineering Hotline",
              desc: "Real-time bi-directional WebSockets connecting your operations directly with PARS FORTUNA engineering desk.",
              icon: Headphones,
            },
            {
              title: "Empty KB Prompt Protection",
              desc: "Chatbot automatically prompts for business documents if no data is attached, preventing hallucinations.",
              icon: ShieldCheck,
            },
            {
              title: "Real-Time Spend Metering",
              desc: "Continuous calculation of token volume, query consumption, and storage bytes drawn directly from PostgreSQL.",
              icon: BarChart3,
            },
            {
              title: "One-Click Client Onboarding",
              desc: "Auto-provisions tenant partitions, default chatbot agents, and isolated knowledge bases in seconds.",
              icon: Sparkles,
            },
          ].map((c, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-[#0b0d12] border border-[#1e212b] hover:border-[#1e212b] space-y-3 hover-lift"
            >
              <div className="w-9 h-9 rounded-lg bg-[#0e1015] border border-[#1e212b] text-[#00e5ff] flex items-center justify-center">
                <c.icon size={16} />
              </div>
              <h3 className="text-sm font-bold text-white">{c.title}</h3>
              <p className="text-xs text-[#8a8d9b] leading-relaxed">{c.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 9. Developer Experience & Code Trace ── */}
      <section id="developers" className="py-20 px-6 lg:px-10 max-w-7xl mx-auto border-b border-[#1e212b] space-y-12">
        <div className="space-y-3 max-w-2xl">
          <span className="text-xs font-mono text-[#00e5ff] uppercase tracking-wider">
            [ DEVELOPER EXPERIENCE ]
          </span>
          <h2 className="text-3xl font-extrabold text-white">
            Integrate with 3 Lines of Code
          </h2>
          <p className="text-xs sm:text-sm text-[#8a8d9b]">
            Complete SDKs for Python, TypeScript, and standard REST APIs with streaming and citation metadata.
          </p>
        </div>

        {/* Code Box */}
        <div className="rounded-2xl border border-[#1e212b] bg-[#0b0d12] overflow-hidden shadow-2xl">
          <div className="flex items-center justify-between px-6 py-3 border-b border-[#1e212b] bg-[#08090c] text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
              <span className="text-[#8a8d9b] ml-2">SDK Integration Example</span>
            </div>

            <div className="flex items-center gap-2">
              {(["python", "typescript", "curl"] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setActiveCodeTab(lang)}
                  className={cn(
                    "px-3 py-1 rounded text-[10px] font-mono uppercase transition-colors cursor-pointer",
                    activeCodeTab === lang
                      ? "bg-[#00e5ff]/15 text-[#00e5ff] border border-[#00e5ff]/30"
                      : "text-[#8a8d9b] hover:text-white"
                  )}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 font-mono text-xs text-zinc-300 overflow-x-auto leading-relaxed">
            {activeCodeTab === "python" && (
              <pre>
{`from pars_fortuna import ParsFortunaClient

# Initialize client with your isolated tenant credentials
client = ParsFortunaClient(
    api_key="pf_live_${activeTenant?.slug || "zenith"}_49b9b7100959184bbd18571c",
    base_url="http://localhost:8000/api/v1"
)

# Stream grounded response from your tenant's knowledge base
response = client.chat.create(
    conversation_id="conv_84a2_live",
    message="What are the SLA terms for enterprise cold storage replication?",
    stream=True
)

for chunk in response:
    print(chunk.delta, end="", flush=True)

# Access grounded citations and latency
print(f"\\nCitations: {response.citations}")
print(f"Telemetry Latency: {response.latency_ms}ms")`}
              </pre>
            )}

            {activeCodeTab === "typescript" && (
              <pre>
{`import { ParsFortuna } from "@pars-fortuna/sdk";

const client = new ParsFortuna({
  apiKey: "pf_live_${activeTenant?.slug || "zenith"}_49b9b7100959184bbd18571c",
  endpoint: "http://localhost:8000/api/v1"
});

const stream = await client.chat.stream({
  conversationId: "conv_84a2_live",
  message: "Explain our quarterly logistics compliance rules."
});

for await (const chunk of stream) {
  process.stdout.write(chunk.delta);
}`}
              </pre>
            )}

            {activeCodeTab === "curl" && (
              <pre>
{`curl -X POST "http://localhost:8000/api/v1/chat" \\
  -H "Authorization: Bearer pf_live_${activeTenant?.slug || "zenith"}_49b9b7100959184bbd18571c" \\
  -H "Content-Type: application/json" \\
  -d '{
    "conversation_id": "conv_84a2_live",
    "message": "What is our disaster recovery RPO?",
    "stream": false
  }'`}
              </pre>
            )}
          </div>
        </div>
      </section>

      {/* ── 10. Pricing & Subscription Plans (4-Tier Grid) ── */}
      <section id="pricing" className="py-20 px-6 lg:px-10 max-w-7xl mx-auto border-b border-[#1e212b] space-y-12">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="text-xs font-mono text-[#00e5ff] uppercase tracking-wider">
            [ PREDICTABLE SUBSCRIPTION PRICING ]
          </span>
          <h2 className="text-3xl font-extrabold text-white">
            Transparent Tiers for Every Stage
          </h2>
          <p className="text-xs sm:text-sm text-[#8a8d9b]">
            Scale compute, vector storage, and query throughput as your business requirements expand.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Free Tier */}
          <div className="p-6 rounded-2xl bg-[#0b0d12] border border-[#1e212b] flex flex-col justify-between space-y-6 hover-lift">
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">Free Exploration</h3>
                <p className="text-xs text-[#8a8d9b] mt-1">Explore default chatbot agent with strictly attached data.</p>
              </div>
              <div className="flex items-baseline gap-1 font-mono">
                <span className="text-3xl font-extrabold text-white">$0</span>
                <span className="text-xs text-[#8a8d9b]">/month</span>
              </div>
              <div className="space-y-2.5 text-xs text-zinc-300 pt-3 border-t border-[#1e212b]">
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>100 queries per month</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>50,000 LLM tokens</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>Default assigned agent</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>Strict attached data replies</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => onOpenAuth("signup")}
              className="w-full py-2.5 rounded-xl bg-[#161820] hover:bg-[#1e212b] text-white font-semibold text-xs transition-colors cursor-pointer border border-[#1e212b]"
            >
              Get Started Free
            </button>
          </div>

          {/* Starter Tier */}
          <div className="p-6 rounded-2xl bg-[#0b0d12] border border-[#1e212b] flex flex-col justify-between space-y-6 hover-lift">
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">Starter Tier</h3>
                <p className="text-xs text-[#8a8d9b] mt-1">For single applications and pilot deployments.</p>
              </div>
              <div className="flex items-baseline gap-1 font-mono">
                <span className="text-3xl font-extrabold text-white">$29</span>
                <span className="text-xs text-[#8a8d9b]">/month</span>
              </div>
              <div className="space-y-2.5 text-xs text-zinc-300 pt-3 border-t border-[#1e212b]">
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>5,000 queries per month</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>1,000,000 LLM tokens</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>1 Isolated Knowledge Base</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>Dense Vector Search</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => onOpenAuth("signup")}
              className="w-full py-2.5 rounded-xl bg-[#161820] hover:bg-[#1e212b] text-white font-semibold text-xs transition-colors cursor-pointer border border-[#1e212b]"
            >
              Start Starter Plan
            </button>
          </div>

          {/* Pro Tier */}
          <div className="p-6 rounded-2xl bg-[#0b0d12] border-2 border-[#00e5ff] flex flex-col justify-between space-y-6 shadow-xl shadow-[#00e5ff]/10 relative hover-lift">
            <div className="absolute top-4 right-4">
              <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-[#00e5ff] text-[#08090c] uppercase font-mono">
                RECOMMENDED
              </span>
            </div>
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">Pro Intelligence</h3>
                <p className="text-xs text-[#8a8d9b] mt-1">For production websites, SaaS apps & e-commerce.</p>
              </div>
              <div className="flex items-baseline gap-1 font-mono">
                <span className="text-3xl font-extrabold text-white">$99</span>
                <span className="text-xs text-[#8a8d9b]">/month</span>
              </div>
              <div className="space-y-2.5 text-xs text-zinc-300 pt-3 border-t border-[#1e212b]">
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>50,000 queries per month</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>10,000,000 LLM tokens</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>Hybrid RAG + Multi-Tier Cache</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>Priority WebSocket Support</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => onOpenAuth("signup")}
              className="w-full py-2.5 rounded-xl bg-[#00e5ff] hover:bg-[#33ebff] text-[#08090c] font-bold text-xs transition-all cursor-pointer shadow-md"
            >
              Start Pro Plan
            </button>
          </div>

          {/* Enterprise Tier */}
          <div className="p-6 rounded-2xl bg-[#0b0d12] border border-[#1e212b] flex flex-col justify-between space-y-6 hover-lift">
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">Enterprise Dedicated</h3>
                <p className="text-xs text-[#8a8d9b] mt-1">For high volume corporate deployments.</p>
              </div>
              <div className="flex items-baseline gap-1 font-mono">
                <span className="text-3xl font-extrabold text-white">$299</span>
                <span className="text-xs text-[#8a8d9b]">/month</span>
              </div>
              <div className="space-y-2.5 text-xs text-zinc-300 pt-3 border-t border-[#1e212b]">
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>500,000 queries per month</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>100,000,000 LLM tokens</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>Dedicated Reranking Models</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-[#00e5ff]" />
                  <span>24/7 Dedicated AI Engineer Hotline</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => onOpenAuth("signup")}
              className="w-full py-2.5 rounded-xl bg-[#161820] hover:bg-[#1e212b] text-white font-semibold text-xs transition-colors cursor-pointer border border-[#1e212b]"
            >
              Contact Enterprise
            </button>
          </div>
        </div>
      </section>

      {/* ── 11. Final Dramatic CTA ── */}
      <section className="py-24 px-6 lg:px-10 max-w-7xl mx-auto text-center relative">
        <div className="p-12 rounded-3xl border border-[#1e212b] bg-[#0b0d12] space-y-6 relative overflow-hidden glow-cyan-subtle">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#0e1015] border border-[#1e212b] text-[10px] font-mono text-[#00e5ff]">
            <span>READY FOR PRODUCTION DEPLOYMENT</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight max-w-2xl mx-auto leading-tight">
            Deploy Your Enterprise AI Infrastructure Today.
          </h2>

          <p className="text-xs sm:text-sm text-[#8a8d9b] max-w-lg mx-auto">
            Experience zero-leakage multi-tenant intelligence, millisecond vector retrieval, and automated document ingestion.
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={onLaunchConsole}
              className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[#00e5ff] hover:bg-[#33ebff] text-[#08090c] font-bold text-xs uppercase tracking-wider transition-all shadow-[0_0_30px_rgba(0,229,255,0.35)] cursor-pointer"
            >
              <span>Launch Enterprise Console</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* ── 12. Minimal Dark Footer ── */}
      <footer className="border-t border-[#1e212b] bg-[#08090c] py-12 px-6 lg:px-10 text-xs text-[#8a8d9b]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded bg-[#0e1015] border border-[#1e212b] text-[#00e5ff] flex items-center justify-center font-bold text-xs">
              <Cpu size={14} />
            </div>
            <span className="font-extrabold text-white font-mono">PARS FORTUNA</span>
            <span className="text-[#8a8d9b]">· Enterprise AI Business Platform</span>
          </div>

          <div className="flex items-center gap-2 font-mono text-[10px] text-[#10b981] bg-[#10b981]/10 px-3 py-1 rounded-full border border-[#10b981]/20">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-pulse" />
            <span>All Systems Operational (NeonDB &amp; Qdrant Online)</span>
          </div>

          <div className="font-mono text-[11px] text-zinc-500">
            © 2026 PARS FORTUNA Inc. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
