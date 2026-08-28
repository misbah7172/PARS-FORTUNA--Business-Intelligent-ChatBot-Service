import React, { useState } from "react";
import { cn } from "@/lib/utils";
import type { BusinessClient } from "@/types";
import {
  ShieldCheck,
  Cpu,
  Zap,
  Layers,
  Database,
  Code2,
  Headphones,
  ArrowRight,
  CheckCircle2,
  Server,
  Lock,
  Search,
  Activity,
  Bot,
  Sparkles,
  ChevronRight,
  ExternalLink,
  HardDrive,
  FileText,
  KeyRound,
  Sliders,
  Check,
} from "lucide-react";

export function LandingPage({
  onLaunchConsole,
  onOpenOnboarding,
  activeTenant,
}: {
  onLaunchConsole: () => void;
  onOpenOnboarding: () => void;
  activeTenant: BusinessClient | null;
}) {
  const [demoQuery, setDemoQuery] = useState("How does tenant vector isolation work in PARS FORTUNA?");
  const [demoActive, setDemoActive] = useState(false);

  const handleDemoSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDemoActive(true);
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-[#fafafa] flex flex-col selection:bg-blue-500/20 selection:text-blue-300">
      {/* ── Top Navigation Bar ── */}
      <nav className="h-16 border-b border-[#27272a] bg-[#09090b]/80 backdrop-blur-md px-6 lg:px-12 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600/10 border border-blue-500/30 text-blue-500 flex items-center justify-center font-bold text-base">
            <Cpu size={18} />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-sm tracking-tight text-white">
              PARS FORTUNA
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700 font-semibold uppercase">
              Enterprise Cloud
            </span>
          </div>
        </div>

        {/* Center Nav Links */}
        <div className="hidden md:flex items-center gap-8 text-xs font-medium text-zinc-400">
          <a href="#services" className="hover:text-white transition-colors">Platform Services</a>
          <a href="#architecture" className="hover:text-white transition-colors">Architecture</a>
          <a href="#ingestion" className="hover:text-white transition-colors">Data Ingestion</a>
          <a href="#pricing" className="hover:text-white transition-colors">Subscriptions</a>
          <a href="#security" className="hover:text-white transition-colors">Security</a>
        </div>

        {/* Right CTA */}
        <div className="flex items-center gap-3">
          {activeTenant ? (
            <button
              onClick={onLaunchConsole}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all shadow-xs cursor-pointer"
            >
              <span>Launch Console ({activeTenant.name})</span>
              <ArrowRight size={13} />
            </button>
          ) : (
            <>
              <button
                onClick={onOpenOnboarding}
                className="px-3.5 py-1.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
              >
                Register Business
              </button>
              <button
                onClick={onLaunchConsole}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all shadow-xs cursor-pointer"
              >
                <span>Client Console</span>
                <ArrowRight size={13} />
              </button>
            </>
          )}
        </div>
      </nav>

      {/* ── Hero Section ── */}
      <section className="relative px-6 lg:px-12 py-20 lg:py-28 max-w-7xl mx-auto w-full flex flex-col items-center text-center space-y-8">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-300">
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          <span>PARS FORTUNA ENTERPRISE AI PLATFORM · v1.0.0</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight max-w-4xl leading-[1.15]">
          Headless Enterprise AI & Configurable RAG Services
        </h1>

        <p className="text-sm sm:text-base text-zinc-400 max-w-2xl leading-relaxed">
          Deploy domain-grounded conversational AI agents isolated strictly to your business data. Powered by dense Qdrant vector space, BM25 lexical keyword ranking, multi-tier sub-15ms caching, and unified REST/SSE SDKs.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
          <button
            onClick={onLaunchConsole}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-all shadow-lg shadow-blue-500/20 cursor-pointer"
          >
            <span>Launch Client Console</span>
            <ChevronRight size={15} />
          </button>

          <button
            onClick={onOpenOnboarding}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-semibold text-xs transition-all cursor-pointer"
          >
            <span>Provision Business Account</span>
          </button>
        </div>

        {/* SLA & Security Trust Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full max-w-4xl pt-8 border-t border-zinc-800/80 text-left">
          <div className="p-4 rounded-xl bg-[#121215] border border-[#27272a]">
            <div className="flex items-center gap-2 text-blue-400 text-xs font-bold mb-1">
              <ShieldCheck size={14} />
              <span>100% Isolated</span>
            </div>
            <span className="text-[11px] text-zinc-400">Tenant cryptographic vector separation</span>
          </div>

          <div className="p-4 rounded-xl bg-[#121215] border border-[#27272a]">
            <div className="flex items-center gap-2 text-blue-400 text-xs font-bold mb-1">
              <Zap size={14} />
              <span>&lt;15ms Latency</span>
            </div>
            <span className="text-[11px] text-zinc-400">Multi-tier exact & semantic cache</span>
          </div>

          <div className="p-4 rounded-xl bg-[#121215] border border-[#27272a]">
            <div className="flex items-center gap-2 text-blue-400 text-xs font-bold mb-1">
              <Layers size={14} />
              <span>Hybrid Search</span>
            </div>
            <span className="text-[11px] text-zinc-400">Dense vectors + BM25 keyword fusion</span>
          </div>

          <div className="p-4 rounded-xl bg-[#121215] border border-[#27272a]">
            <div className="flex items-center gap-2 text-blue-400 text-xs font-bold mb-1">
              <Headphones size={14} />
              <span>Direct Support</span>
            </div>
            <span className="text-[11px] text-zinc-400">Live engineer hotline & SLA desk</span>
          </div>
        </div>
      </section>

      {/* ── Live Grounded Interactive Demo ── */}
      <section className="px-6 lg:px-12 py-16 bg-[#0e0e11] border-y border-[#27272a]">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold text-white">Interactive Grounded Retrieval Demo</h2>
            <p className="text-xs text-zinc-400 max-w-xl mx-auto">
              Experience how our hybrid RAG engine retrieves domain chunks and answers with exact citations.
            </p>
          </div>

          <div className="rounded-2xl border border-[#27272a] bg-[#121215] p-6 shadow-xl space-y-6">
            <form onSubmit={handleDemoSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={demoQuery}
                  onChange={(e) => setDemoQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#09090b] border border-[#27272a] text-xs text-white outline-none focus:border-blue-500 font-medium"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Execute Query
              </button>
            </form>

            {/* Answer Display */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
              <div className="md:col-span-8 p-4 rounded-xl bg-[#09090b] border border-[#27272a] space-y-3">
                <div className="flex items-center justify-between text-zinc-400 text-[11px] pb-2 border-b border-[#27272a]">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Bot size={14} className="text-blue-500" />
                    <span>Grounded Assistant Answer</span>
                  </span>
                  <span className="text-blue-400 font-mono text-[10px]">HYBRID RAG (RRF 0.5)</span>
                </div>
                <p className="text-zinc-200 leading-relaxed">
                  In PARS FORTUNA, tenant vector isolation is enforced at the database and retrieval levels. Each business tenant is provisioned with a cryptographic partition ID. Document embeddings are indexed in Qdrant collections tagged strictly with the <code className="text-blue-400 bg-zinc-900 px-1 py-0.5 rounded font-mono">tenant_id</code> payload filter, guaranteeing zero cross-client data bleeding during dense vector search.
                </p>
                <div className="flex items-center gap-2 pt-2 text-[10px] text-zinc-400">
                  <span className="font-bold text-zinc-300">Retrieved Citations:</span>
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-blue-400 font-mono">
                    PARS_FORTUNA_Architecture_Spec.pdf (Page 4)
                  </span>
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-blue-400 font-mono">
                    Tenant_Isolation_Security.docx (Page 1)
                  </span>
                </div>
              </div>

              <div className="md:col-span-4 p-4 rounded-xl bg-[#09090b] border border-[#27272a] space-y-2 font-mono text-[10px]">
                <span className="font-bold text-zinc-300 block mb-2 font-sans text-xs">Execution Telemetry</span>
                <div className="flex justify-between py-1 border-b border-zinc-800 text-zinc-400">
                  <span>Vector Metric:</span>
                  <span className="text-zinc-200">Cosine (Dense)</span>
                </div>
                <div className="flex justify-between py-1 border-b border-zinc-800 text-zinc-400">
                  <span>Lexical Metric:</span>
                  <span className="text-zinc-200">BM25 (Sparse)</span>
                </div>
                <div className="flex justify-between py-1 border-b border-zinc-800 text-zinc-400">
                  <span>Top-K Context:</span>
                  <span className="text-blue-400">10 Chunks</span>
                </div>
                <div className="flex justify-between py-1 text-zinc-400">
                  <span>Latency:</span>
                  <span className="text-emerald-400 font-bold">14.2ms</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Core Services & Capabilities Grid ── */}
      <section id="services" className="px-6 lg:px-12 py-20 max-w-7xl mx-auto w-full space-y-12">
        <div className="text-center space-y-2">
          <span className="text-xs font-bold text-blue-500 uppercase tracking-wider font-mono">
            Platform Capabilities
          </span>
          <h2 className="text-3xl font-extrabold text-white">Enterprise AI Services & Architecture</h2>
          <p className="text-xs text-zinc-400 max-w-xl mx-auto">
            Everything your organization needs to deploy, configure, and maintain domain-grounded intelligence services.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Service 1 */}
          <div className="p-6 rounded-2xl bg-[#121215] border border-[#27272a] hover:border-zinc-700 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <ShieldCheck size={20} />
            </div>
            <h3 className="text-sm font-bold text-white">Cryptographic Tenant Isolation</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Every client organization receives an isolated database tenant partition, dedicated API bearer tokens, and scoped Qdrant vector space. Zero data bleeding between business clients.
            </p>
          </div>

          {/* Service 2 */}
          <div className="p-6 rounded-2xl bg-[#121215] border border-[#27272a] hover:border-zinc-700 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <Layers size={20} />
            </div>
            <h3 className="text-sm font-bold text-white">Hybrid RRF Search Engine</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Combines dense neural embeddings (BAAI/BGE-M3) for semantic intent with sparse BM25 lexical keyword matching, fused via configurable Reciprocal Rank Fusion algorithms.
            </p>
          </div>

          {/* Service 3 */}
          <div className="p-6 rounded-2xl bg-[#121215] border border-[#27272a] hover:border-zinc-700 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <Zap size={20} />
            </div>
            <h3 className="text-sm font-bold text-white">Multi-Tier Redis Caching</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Dual-layer L1 exact query matching and L2 semantic similarity caching with cosine thresholding. Delivers instant sub-15ms answers while drastically reducing upstream LLM token costs.
            </p>
          </div>

          {/* Service 4 */}
          <div className="p-6 rounded-2xl bg-[#121215] border border-[#27272a] hover:border-zinc-700 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <Database size={20} />
            </div>
            <h3 className="text-sm font-bold text-white">Automated Vector Ingestion</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Drop in PDF, DOCX, CSV, TXT, or Markdown documents. Our automated pipeline handles structured parsing, recursive token overlap chunking, vector embedding, and live indexing.
            </p>
          </div>

          {/* Service 5 */}
          <div className="p-6 rounded-2xl bg-[#121215] border border-[#27272a] hover:border-zinc-700 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <Code2 size={20} />
            </div>
            <h3 className="text-sm font-bold text-white">Headless Developer SDKs</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Integrate your configured AI assistant into websites, customer portals, or mobile apps in minutes using our React Hooks, JavaScript SDK, Python SDK, or standard Server-Sent Events (SSE).
            </p>
          </div>

          {/* Service 6 */}
          <div className="p-6 rounded-2xl bg-[#121215] border border-[#27272a] hover:border-zinc-700 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <Headphones size={20} />
            </div>
            <h3 className="text-sm font-bold text-white">Live Engineering Support Desk</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Direct real-time communications channel connecting your technical team directly to PARS FORTUNA AI engineers through the web portal and admin operations desk.
            </p>
          </div>
        </div>
      </section>

      {/* ── Data Ingestion & Architecture Flow ── */}
      <section id="architecture" className="px-6 lg:px-12 py-20 bg-[#0e0e11] border-t border-[#27272a]">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold text-blue-500 uppercase tracking-wider font-mono">
              System Pipeline
            </span>
            <h2 className="text-3xl font-extrabold text-white">End-to-End Grounded Data Architecture</h2>
            <p className="text-xs text-zinc-400 max-w-xl mx-auto">
              How domain knowledge transitions from raw documentation to grounded conversational responses.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-xs">
            {/* Step 1 */}
            <div className="p-5 rounded-2xl bg-[#121215] border border-[#27272a] space-y-2 text-left relative">
              <div className="flex items-center justify-between">
                <span className="font-mono text-blue-400 font-bold">01</span>
                <FileText size={16} className="text-zinc-400" />
              </div>
              <h4 className="font-bold text-white">Document Ingest</h4>
              <p className="text-[11px] text-zinc-400">PDF, DOCX, TXT files stored in isolated S3 buckets.</p>
            </div>

            {/* Step 2 */}
            <div className="p-5 rounded-2xl bg-[#121215] border border-[#27272a] space-y-2 text-left relative">
              <div className="flex items-center justify-between">
                <span className="font-mono text-blue-400 font-bold">02</span>
                <Layers size={16} className="text-zinc-400" />
              </div>
              <h4 className="font-bold text-white">Recursive Chunk</h4>
              <p className="text-[11px] text-zinc-400">Partitioned into 512-token chunks with 50-token overlap.</p>
            </div>

            {/* Step 3 */}
            <div className="p-5 rounded-2xl bg-[#121215] border border-[#27272a] space-y-2 text-left relative">
              <div className="flex items-center justify-between">
                <span className="font-mono text-blue-400 font-bold">03</span>
                <Cpu size={16} className="text-zinc-400" />
              </div>
              <h4 className="font-bold text-white">Vector Embedding</h4>
              <p className="text-[11px] text-zinc-400">Indexed in Qdrant dense vector database with payload isolation.</p>
            </div>

            {/* Step 4 */}
            <div className="p-5 rounded-2xl bg-[#121215] border border-[#27272a] space-y-2 text-left relative">
              <div className="flex items-center justify-between">
                <span className="font-mono text-blue-400 font-bold">04</span>
                <Zap size={16} className="text-zinc-400" />
              </div>
              <h4 className="font-bold text-white">Hybrid Retrieval</h4>
              <p className="text-[11px] text-zinc-400">Cosine dense + BM25 keyword fusion + cross-reranking.</p>
            </div>

            {/* Step 5 */}
            <div className="p-5 rounded-2xl bg-[#121215] border border-[#27272a] space-y-2 text-left relative">
              <div className="flex items-center justify-between">
                <span className="font-mono text-blue-400 font-bold">05</span>
                <Bot size={16} className="text-zinc-400" />
              </div>
              <h4 className="font-bold text-white">Grounded Answer</h4>
              <p className="text-[11px] text-zinc-400">Streamed via SSE with strict document citations.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Subscriptions & Pricing ── */}
      <section id="pricing" className="px-6 lg:px-12 py-20 max-w-7xl mx-auto w-full space-y-12">
        <div className="text-center space-y-2">
          <span className="text-xs font-bold text-blue-500 uppercase tracking-wider font-mono">
            Transparent Pricing
          </span>
          <h2 className="text-3xl font-extrabold text-white">Enterprise Cloud Subscription Plans</h2>
          <p className="text-xs text-zinc-400 max-w-xl mx-auto">
            Predictable monthly billing based on query volume and compute capacity. Upgrade or adjust anytime from your console.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Starter Plan */}
          <div className="p-6 rounded-2xl bg-[#121215] border border-[#27272a] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">Starter Tier</h3>
                <p className="text-xs text-zinc-400 mt-1">For single applications and pilot deployments.</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-white">$29</span>
                <span className="text-xs text-zinc-400">/month</span>
              </div>
              <div className="space-y-2.5 text-xs text-zinc-300 pt-3 border-t border-[#27272a]">
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>5,000 queries per month</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>1,000,000 LLM tokens</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>1 Isolated Knowledge Base</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>Standard Vector Retrieval</span>
                </div>
              </div>
            </div>
            <button
              onClick={onOpenOnboarding}
              className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              Get Started
            </button>
          </div>

          {/* Pro Plan */}
          <div className="p-6 rounded-2xl bg-[#121215] border-2 border-blue-500 flex flex-col justify-between space-y-6 shadow-xl shadow-blue-500/10 relative">
            <div className="absolute top-4 right-4">
              <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-blue-600 text-white uppercase font-mono">
                RECOMMENDED
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">Pro Intelligence</h3>
                <p className="text-xs text-zinc-400 mt-1">For production websites, SaaS apps & e-commerce.</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-white">$99</span>
                <span className="text-xs text-zinc-400">/month</span>
              </div>
              <div className="space-y-2.5 text-xs text-zinc-300 pt-3 border-t border-[#27272a]">
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>50,000 queries per month</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>10,000,000 LLM tokens</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>Unlimited Knowledge Base Collections</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>Hybrid RAG + Multi-Tier Redis Cache</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>Priority Live Support Desk</span>
                </div>
              </div>
            </div>
            <button
              onClick={onOpenOnboarding}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-colors cursor-pointer shadow-md"
            >
              Start Pro Plan
            </button>
          </div>

          {/* Enterprise Plan */}
          <div className="p-6 rounded-2xl bg-[#121215] border border-[#27272a] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">Enterprise Dedicated</h3>
                <p className="text-xs text-zinc-400 mt-1">For large corporations, high volume & custom SLA.</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-white">$299</span>
                <span className="text-xs text-zinc-400">/month</span>
              </div>
              <div className="space-y-2.5 text-xs text-zinc-300 pt-3 border-t border-[#27272a]">
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>500,000 queries per month</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>100,000,000 LLM tokens</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>Custom fine-tuned personas & models</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>99.99% Availability SLA</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-blue-400" />
                  <span>24/7 Dedicated AI Engineer Hotline</span>
                </div>
              </div>
            </div>
            <button
              onClick={onOpenOnboarding}
              className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              Contact Enterprise
            </button>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-[#27272a] bg-[#09090b] py-12 px-6 lg:px-12 text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded bg-blue-600/10 border border-blue-500/30 text-blue-400 flex items-center justify-center font-bold text-xs">
              <Cpu size={14} />
            </div>
            <span className="font-bold text-zinc-300">PARS FORTUNA</span>
            <span>· Enterprise AI Business Platform</span>
          </div>

          <div className="flex items-center gap-6">
            <span>Unified Architecture</span>
            <span>PostgreSQL (NeonDB)</span>
            <span>Qdrant Vector Engine</span>
            <span>Redis L1/L2</span>
          </div>

          <div>
            © 2026 PARS FORTUNA Inc. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
