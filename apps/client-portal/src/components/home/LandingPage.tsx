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
  Radio,
  Sliders,
  ChevronRight,
  Headphones,
  Globe,
  Plus,
  Minus,
  HelpCircle,
  Building2,
  Workflow,
  AlertTriangle,
  EyeOff,
  Flame,
} from "lucide-react";
import { IsometricWaveGraphic } from "./IsometricWaveGraphic";
import { StreamTokenAnimator } from "./StreamTokenAnimator";
import { FortunaLogo } from "@/components/common/FortunaLogo";

// Custom Letter Scramble Decryption Hook
function useScrambleText(targetText: string, delay: number = 80, speed: number = 25) {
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
  const headlineLine1 = useScrambleText("The intelligence that", 80, 25);
  const headlineLine2 = useScrambleText("never hallucinates.", 380, 25);

  // Dynamic Navbar Transparency on Hero
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Controlled Step & Horizontal Card Pinner
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [translateX, setTranslateX] = useState(0);
  const [scrollPercent, setScrollPercent] = useState(0);
  const horizontalSectionRef = useRef<HTMLDivElement>(null);
  const cardsTrackRef = useRef<HTMLDivElement>(null);
  const isScrollingRef = useRef(false);

  // FAQ Accordion State
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Wheel listener: when hovering over or focused on caching section, step cards 1-by-1
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const section = horizontalSectionRef.current;
      const track = cardsTrackRef.current;
      if (!section || !track) return;

      const rect = section.getBoundingClientRect();
      // Active when section is prominent in center viewport
      const isSectionInMiddle = rect.top <= 150 && rect.bottom >= window.innerHeight - 150;

      if (!isSectionInMiddle) return;

      const cards = track.children;
      const totalCards = cards.length;
      if (totalCards === 0) return;

      // Scrolling Down (Next Card)
      if (e.deltaY > 0) {
        if (activeCardIndex < totalCards - 1) {
          e.preventDefault();
          if (isScrollingRef.current) return;
          isScrollingRef.current = true;
          setActiveCardIndex((prev) => Math.min(prev + 1, totalCards - 1));
          setTimeout(() => {
            isScrollingRef.current = false;
          }, 350);
        }
      } else if (e.deltaY < 0) {
        // Scrolling Up (Previous Card)
        if (activeCardIndex > 0) {
          e.preventDefault();
          if (isScrollingRef.current) return;
          isScrollingRef.current = true;
          setActiveCardIndex((prev) => Math.max(prev - 1, 0));
          setTimeout(() => {
            isScrollingRef.current = false;
          }, 350);
        }
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => window.removeEventListener("wheel", handleWheel);
  }, [activeCardIndex]);

  // Update translateX based on activeCardIndex
  useEffect(() => {
    const track = cardsTrackRef.current;
    if (!track) return;
    const cards = track.children;
    if (!cards || cards.length === 0) return;

    const firstCard = cards[0] as HTMLElement;
    const targetCard = cards[activeCardIndex] as HTMLElement;
    if (targetCard) {
      const distance = targetCard.offsetLeft - firstCard.offsetLeft;
      setTranslateX(distance);
      setScrollPercent(activeCardIndex / (cards.length - 1));
    }
  }, [activeCardIndex]);

  // Real FORTUNA FAQs
  const faqs = [
    {
      q: "How does Pars Fortuna guarantee zero hallucinations?",
      a: "Every response is strictly grounded in your tenant's indexed documents, database records, and customer logs. We use hybrid BGE-M3 (1024-dim dense) and BM25 sparse retrieval with reciprocal reranking. When pertinent context is absent, the agent adheres to strict bounds rather than fabricating unverified claims.",
    },
    {
      q: "How is multi-tenant business data partitioned and secured?",
      a: "Each enterprise tenant operates inside an isolated cryptographic partition with unique API keys and dedicated collection namespaces in Qdrant and Neon PostgreSQL. Zero cross-company key collision or shared cache poisoning is mathematically possible.",
    },
    {
      q: "How fast is the sub-15ms semantic caching layer?",
      a: "Our L1 Semantic Memory evaluates incoming query embeddings against previously synthesized answers. When cosine similarity is ≥ 0.95, it serves verified grounded answers in under 15ms for zero model token consumption.",
    },
    {
      q: "What data formats and sources can I connect?",
      a: "Pars Fortuna natively ingests PDFs, Word DOCX, Markdown, Plain Text, CSV, JSON, live PostgreSQL database tables, and website crawler feeds with automated chunking, token budgeting, and vector representation.",
    },
    {
      q: "Can I customize the chatbot persona, model router, and tone?",
      a: "Yes. In the Chatbot Agent Studio, you can configure system prompts, strictness thresholds, temperature, response length, and route inferences dynamically across OpenRouter, OpenAI, Claude, or self-hosted models.",
    },
    {
      q: "How quickly can my engineering team integrate the Chatbot SDK?",
      a: "Integration takes less than 5 minutes using our drop-in JavaScript widget, Python SDK, or standard HTTP streaming WebSocket hotline. Full API key authentication and telemetry metrics are included out of the box.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#050608] text-[#ffffff] selection:bg-[#ccff00]/25 selection:text-white relative overflow-x-hidden font-['Google_Sans',sans-serif]">
      {/* ── Background Subtle Center Radial Neon Yellow Glow ── */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_35%,rgba(204,255,0,0.04),rgba(5,6,8,0))] pointer-events-none z-0 transition-opacity duration-1000" />
      <div className="fixed inset-0 bg-tech-grid opacity-25 pointer-events-none z-0" />

      {/* ── Persistent Background Rotated "PUBLICA" Codename Watermark ── */}
      <div className="fixed right-0 top-[calc(50%+30px)] -translate-y-1/2 translate-x-[38%] rotate-90 origin-center pointer-events-none select-none z-0 flex items-center justify-center">
        <span className="text-[8.5vh] sm:text-[9.5vh] lg:text-[10.5vh] font-black tracking-[0.28em] leading-none uppercase text-transparent bg-clip-text bg-gradient-to-b from-[#ccff00]/[0.14] via-[#ccff00]/[0.07] to-[#ccff00]/[0.01] drop-shadow-[0_0_30px_rgba(204,255,0,0.06)] font-mono whitespace-nowrap">
          PUBLICA
        </span>
      </div>

      {/* ── 1. Dynamic Transparent Top Navigation (Transitions smoothly on scroll) ── */}
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-50 w-full transition-all duration-500 ease-in-out",
          isScrolled
            ? "backdrop-blur-md bg-[#050608]/85 border-b border-white/[0.04] shadow-lg shadow-black/40 py-4"
            : "bg-transparent border-b border-transparent py-5 sm:py-6"
        )}
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 flex items-center justify-between w-full transition-all duration-300">
          {/* Left Navigation Links */}
          <div className="flex items-center gap-6 text-xs font-mono text-zinc-400">
            <a href="#about" className="flex items-center gap-2 hover:text-white transition-colors duration-200 cursor-pointer">
              <span className="text-[#ccff00]">→</span>
              <span>About</span>
            </a>
            <a href="#mission" className="hidden sm:inline hover:text-white transition-colors duration-200 cursor-pointer">
              Mission
            </a>
            <a href="#caching" className="hidden md:inline hover:text-white transition-colors duration-200 cursor-pointer">
              Caching
            </a>
            <a href="#publica" className="hidden lg:inline hover:text-white transition-colors duration-200 cursor-pointer">
              v1.0 Publica
            </a>
            <a href="#changelog" className="hidden lg:inline hover:text-white transition-colors duration-200 cursor-pointer">
              Changelog
            </a>
            <a href="#architecture" className="hidden md:inline hover:text-white transition-colors duration-200 cursor-pointer">
              Architecture
            </a>
            <a href="#pricing" className="hidden lg:inline hover:text-white transition-colors duration-200 cursor-pointer">
              Pricing
            </a>
            <a href="#faq" className="hidden lg:inline hover:text-white transition-colors duration-200 cursor-pointer">
              FAQ
            </a>
          </div>

          {/* Center Minimal Geometric Brand Mark */}
          <div className="flex items-center gap-3 group cursor-pointer transition-transform duration-300 hover:scale-105">
            <FortunaLogo size={22} glow className="group-hover:scale-110" />
            <span className="font-extrabold text-sm tracking-widest text-white uppercase font-mono">
              FORTUNA
            </span>
          </div>

          {/* Right CTA Button */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => onOpenAuth("signin")}
              className="text-xs font-mono text-zinc-400 hover:text-white transition-colors duration-200 cursor-pointer hidden sm:block"
            >
              Sign In
            </button>
            <button
              onClick={onLaunchConsole}
              className="px-5 py-2 rounded-xl bg-[#ccff00] text-[#050608] hover:bg-[#d9ff33] font-bold text-xs transition-all duration-300 ease-out shadow-[0_0_20px_rgba(204,255,0,0.25)] hover:shadow-[0_0_28px_rgba(204,255,0,0.45)] hover:scale-[1.02] active:scale-[0.98] cursor-pointer font-mono"
            >
              {activeTenant ? "Launch Console" : "Book a Demo"}
            </button>
          </div>
        </div>
      </header>

      {/* ── 2. Full-Screen Hero Section ── */}
      <section className="relative z-10 min-h-[calc(100vh-80px)] w-full flex flex-col justify-between pt-28 pb-16">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 w-full flex flex-col justify-between flex-1">
          {/* Huge Full-Screen Headline */}
          <div className="my-auto py-8">
            <h1 className="text-5xl sm:text-7xl md:text-8xl lg:text-[100px] xl:text-[118px] font-bold tracking-tight leading-[1.04] text-white">
              <span className="block text-white transition-opacity duration-700">
                {headlineLine1}
              </span>
              <span className="block text-transparent bg-clip-text bg-gradient-to-b from-[#ffffff] via-[#f7ff9e] to-[#ccff00] transition-opacity duration-700">
                {headlineLine2}
              </span>
            </h1>
          </div>

          {/* Bottom Hero Information Row */}
          <div id="about" className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end border-t border-white/[0.06] pt-10 text-xs font-mono">
            {/* Left Metadata Description */}
            <div className="md:col-span-7 space-y-2">
              <div className="flex items-center gap-2 text-[#ccff00] font-bold text-[11px]">
                <span>—</span>
                <span>ABOUT FORTUNA</span>
              </div>
              <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed max-w-lg font-mono">
                Pars Fortuna isolates enterprise business data in dedicated vector VPC partitions. High-throughput hybrid retrieval with sub-15ms semantic caching.
              </p>
            </div>

            {/* Right Uptime / VPC Badge */}
            <div className="md:col-span-5 flex md:justify-end items-center gap-2 text-zinc-400 font-mono text-xs">
              <span>99.99% GROUNDED UPTIME</span>
              <span className="text-[#ccff00] font-bold">←</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Trusted By / Client Ecosystem Ribbon ── */}
      <section className="w-full border-t border-white/[0.04] py-14 text-xs font-mono relative z-10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 w-full flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="text-zinc-500 uppercase tracking-widest text-[11px] shrink-0">
            ENTERPRISE DEPLOYMENTS &amp; TENANT PARTITIONS
          </div>
          <div className="flex flex-wrap items-center gap-6 sm:gap-8 text-zinc-400 font-bold text-xs sm:text-sm">
            <span className="hover:text-white transition-colors duration-200 cursor-default">NEXORA CLOUD</span>
            <span className="hover:text-white transition-colors duration-200 cursor-default">APEX LOGISTICS</span>
            <span className="hover:text-white transition-colors duration-200 cursor-default">SCREENFACTS AI</span>
            <span className="hover:text-white transition-colors duration-200 cursor-default">CLUSTON NETWORKS</span>
            <span className="hover:text-white transition-colors duration-200 cursor-default">EASY DRIVE GLOBAL</span>
          </div>
        </div>
      </section>

      {/* ── 4. The Mission Section ── */}
      <section id="mission" className="w-full border-t border-white/[0.05] py-24 sm:py-28 relative z-10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Left Content Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-[#ccff00] uppercase tracking-wider font-bold">THE MISSION</span>
                <div className="h-px w-16 bg-[#ccff00]/40" />
              </div>
              <h2 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-tight">
                You can't trust what isn't grounded.
              </h2>
              <p className="text-base sm:text-lg text-zinc-400 leading-relaxed font-sans">
                Pars Fortuna anchors every inference in your verified company documents, databases, and customer records. When your models are grounded in private vector partitions, your customer care and operations agents never guess or hallucinate.
              </p>

              {/* Grounded Value Pills */}
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3.5 font-mono text-xs">
                <div className="p-3.5 rounded-2xl bg-[#090a0f] border border-white/[0.08] flex items-center gap-3 shadow-lg">
                  <div className="w-2 h-2 rounded-full bg-[#ccff00] shadow-[0_0_8px_#ccff00]" />
                  <span className="text-zinc-300 font-semibold">0% Hallucination Tolerance</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#090a0f] border border-white/[0.08] flex items-center gap-3 shadow-lg">
                  <div className="w-2 h-2 rounded-full bg-[#ccff00] shadow-[0_0_8px_#ccff00]" />
                  <span className="text-zinc-300 font-semibold">Sub-15ms L1/L2 Cache Velocity</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#090a0f] border border-white/[0.08] flex items-center gap-3 shadow-lg">
                  <div className="w-2 h-2 rounded-full bg-[#ccff00] shadow-[0_0_8px_#ccff00]" />
                  <span className="text-zinc-300 font-semibold">Dedicated Vector VPC Partitions</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#090a0f] border border-white/[0.08] flex items-center gap-3 shadow-lg">
                  <div className="w-2 h-2 rounded-full bg-[#ccff00] shadow-[0_0_8px_#ccff00]" />
                  <span className="text-zinc-300 font-semibold">Multi-Model Intelligent Routing</span>
                </div>
              </div>
            </div>

            {/* Right Interactive 3D Wave Graphic Column */}
            <div className="lg:col-span-5 w-full">
              <IsometricWaveGraphic
                title="Sub-15ms Grounded Precision"
                description="Pars Fortuna fuses dense neural vectors and hybrid BM25 retrieval with instant semantic caching, ensuring zero hallucinations and absolute provenance across enterprise workloads."
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. The Caching Layer ── */}
      <section
        id="caching"
        ref={horizontalSectionRef}
        className="w-full py-20 sm:py-28 relative z-20 overflow-hidden border-t border-white/[0.04]"
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 w-full">
          {/* Header Inside Section */}
          <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 w-full">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-[#ccff00] uppercase tracking-wider font-bold">THE CACHING LAYER</span>
                <div className="h-px w-12 bg-[#ccff00]/40" />
              </div>
              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
                Sub-15ms Semantic &amp; Exact Cache
              </h2>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono text-zinc-400">
              <span className="hidden sm:inline text-zinc-500">STAGE [{activeCardIndex + 1}/4]</span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={activeCardIndex === 0}
                  onClick={() => setActiveCardIndex((prev) => Math.max(prev - 1, 0))}
                  className="p-1.5 rounded-lg border border-white/10 hover:border-[#ccff00]/40 text-zinc-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer"
                  title="Previous Card"
                >
                  ←
                </button>
                <button
                  type="button"
                  disabled={activeCardIndex === 3}
                  onClick={() => setActiveCardIndex((prev) => Math.min(prev + 1, 3))}
                  className="p-1.5 rounded-lg border border-white/10 hover:border-[#ccff00]/40 text-zinc-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer"
                  title="Next Card"
                >
                  →
                </button>
              </div>

              <div className="w-20 h-1 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="bg-[#ccff00] h-full transition-all duration-500 ease-out shadow-[0_0_8px_#ccff00]"
                  style={{ width: `${((activeCardIndex + 1) / 4) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Horizontal Track Container */}
          <div className="w-full overflow-visible">
            <div
              ref={cardsTrackRef}
              className="flex gap-6 sm:gap-8 transition-transform duration-700 cubic-bezier(0.16, 1, 0.3, 1) pr-48"
              style={{
                transform: `translateX(-${translateX}px)`,
              }}
            >
              {/* Card 1: L1 Semantic Memory */}
              <div className="w-[85vw] sm:w-[440px] md:w-[480px] shrink-0 p-7 sm:p-9 rounded-3xl bg-[#090a0f] border border-white/10 hover:border-[#ccff00]/40 transition-all duration-300 ease-out hover:-translate-y-1 space-y-6 shadow-2xl relative overflow-hidden group">
                <div className="w-11 h-11 rounded-2xl bg-[#ccff00]/10 border border-[#ccff00]/20 text-[#ccff00] flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                  <Zap size={22} />
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white tracking-tight">
                    L1 Semantic Memory
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2.5 leading-relaxed">
                    Evaluates cosine distance between incoming prompts and previously synthesized answers. Instant &lt;15ms delivery for 0 token cost.
                  </p>
                </div>

                {/* Telemetry Metric Box */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#050608] border border-white/[0.06] flex items-center justify-between text-xs font-mono">
                  <div className="space-y-1">
                    <span className="text-[10px] text-zinc-500 block uppercase">SIMILARITY THRESHOLD</span>
                    <span className="text-[#ccff00] font-bold text-sm">COSINE ≥ 0.95</span>
                  </div>
                  <div className="space-y-1 text-right">
                    <span className="text-[10px] text-zinc-500 block uppercase">RESPONSE TIME</span>
                    <span className="text-emerald-400 font-bold text-sm">12.4ms</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Query Deduplication */}
              <div className="w-[85vw] sm:w-[440px] md:w-[480px] shrink-0 p-7 sm:p-9 rounded-3xl bg-[#090a0f] border border-white/10 hover:border-[#ccff00]/40 transition-all duration-300 ease-out hover:-translate-y-1 space-y-6 shadow-2xl relative overflow-hidden group">
                <div className="w-11 h-11 rounded-2xl bg-[#ccff00]/10 border border-[#ccff00]/20 text-[#ccff00] flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                  <Layers size={22} />
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white tracking-tight">
                    Query Deduplication
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2.5 leading-relaxed">
                    Identical customer inquiries across your web app bypass redundant vector search passes, cutting model compute costs by over 80%.
                  </p>
                </div>

                {/* Telemetry Grid */}
                <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center text-xs font-mono">
                  <div className="p-3 sm:p-3.5 rounded-xl bg-[#050608] border border-white/[0.06]">
                    <span className="text-[9px] text-zinc-500 block uppercase">CPU QUEUE</span>
                    <span className="text-white font-bold">0ms</span>
                  </div>
                  <div className="p-3 sm:p-3.5 rounded-xl bg-[#050608] border border-[#ccff00]/20">
                    <span className="text-[9px] text-zinc-500 block uppercase">TOKENS SAVED</span>
                    <span className="text-[#ccff00] font-bold">98.4%</span>
                  </div>
                  <div className="p-3 sm:p-3.5 rounded-xl bg-[#050608] border border-white/[0.06]">
                    <span className="text-[9px] text-zinc-500 block uppercase">HIT RATIO</span>
                    <span className="text-emerald-400 font-bold">94.2%</span>
                  </div>
                </div>
              </div>

              {/* Card 3: L2 Redis Multi-Tenant Partition */}
              <div className="w-[85vw] sm:w-[440px] md:w-[480px] shrink-0 p-7 sm:p-9 rounded-3xl bg-[#090a0f] border border-white/10 hover:border-[#ccff00]/40 transition-all duration-300 ease-out hover:-translate-y-1 space-y-6 shadow-2xl relative overflow-hidden group">
                <div className="w-11 h-11 rounded-2xl bg-[#ccff00]/10 border border-[#ccff00]/20 text-[#ccff00] flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                  <Database size={22} />
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white tracking-tight">
                    L2 Redis Partition
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2.5 leading-relaxed">
                    Persistent key-value caching partitioned by tenant UUID. Zero cross-company key collision or cache pollution.
                  </p>
                </div>

                {/* Key-Value Block */}
                <div className="p-4 rounded-2xl bg-[#050608] border border-white/[0.06] space-y-2 text-xs font-mono">
                  <div className="flex justify-between text-zinc-400">
                    <span>KEY: <strong className="text-white">zenith:cache:84a2</strong></span>
                    <span className="text-[#ccff00]">TTL 86400s</span>
                  </div>
                  <div className="p-2 rounded bg-zinc-900/60 text-[10px] text-zinc-300 truncate">
                    PAYLOAD: {"{\"grounded\": true, \"citations\": 2, \"tokens\": 0}"}
                  </div>
                </div>
              </div>

              {/* Card 4: Novel Query Grounding */}
              <div className="w-[85vw] sm:w-[440px] md:w-[480px] shrink-0 p-7 sm:p-9 rounded-3xl bg-[#090a0f] border border-white/10 hover:border-[#ccff00]/40 transition-all duration-300 ease-out hover:-translate-y-1 space-y-6 shadow-2xl relative overflow-hidden group">
                <div className="w-11 h-11 rounded-2xl bg-[#ccff00]/10 border border-[#ccff00]/20 text-[#ccff00] flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                  <Bot size={22} />
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white tracking-tight">
                    Deep Vector Grounding
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2.5 leading-relaxed">
                    When cache misses occur, the pipeline triggers dense BGE-M3 (1024-dim) vector retrieval + BM25 reciprocal reranking.
                  </p>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-[#050608] border border-white/[0.06] flex items-center justify-between text-xs font-mono">
                  <span className="text-zinc-400">Qdrant Vector Cluster</span>
                  <span className="text-emerald-400 font-bold text-sm">100% Grounded</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. PARS FORTUNA v1.0 PUBLICA Release Announcement ── */}
      <section id="publica" className="w-full py-16 sm:py-24 relative z-10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 w-full">
          <div className="rounded-3xl border border-white/10 bg-[#090a0f] p-8 sm:p-12 lg:p-14 relative overflow-hidden shadow-2xl">
            {/* Subtle Neon Yellow Ambient Glow */}
            <div className="absolute -right-16 -top-16 w-80 h-80 bg-[#ccff00]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -left-16 -bottom-16 w-80 h-80 bg-[#ccff00]/5 rounded-full blur-3xl pointer-events-none" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">
              {/* Left Column: Headline & Story */}
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#ccff00]/10 border border-[#ccff00]/30 text-[#ccff00] text-xs font-mono font-semibold shadow-[0_0_12px_rgba(204,255,0,0.15)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ccff00] animate-pulse" />
                  <span>PARS FORTUNA v1.0 PUBLICA</span>
                  <span className="text-zinc-500">·</span>
                  <span className="text-zinc-300">GENERAL AVAILABILITY</span>
                </div>

                <h2 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-[1.15]">
                  The next generation of enterprise grounded AI is now live.
                </h2>

                <p className="text-xs sm:text-sm lg:text-base text-zinc-400 leading-relaxed max-w-2xl">
                  <strong className="text-white font-semibold">PARS FORTUNA v1.0 Publica</strong> is officially released for public enterprise deployments. Engineered from the ground up to eliminate hallucinations with dense BGE-M3 + BM25 hybrid fusion, cryptographic multi-tenant partitions, sub-15ms semantic memory caching, and real-time streaming SDKs.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-4 font-mono text-xs sm:text-sm">
                  <button
                    onClick={onOpenAuth}
                    className="px-6 py-3 rounded-xl bg-[#ccff00] hover:bg-[#d9ff33] text-[#050608] font-bold transition-all duration-300 shadow-[0_0_20px_rgba(204,255,0,0.25)] hover:shadow-[0_0_28px_rgba(204,255,0,0.45)] hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                  >
                    Deploy on v1.0 Publica →
                  </button>
                  <a
                    href="#changelog"
                    className="px-6 py-3 rounded-xl bg-[#050608] hover:bg-[#12141c] border border-white/10 text-white font-semibold transition-all duration-200 cursor-pointer hover:border-white/20"
                  >
                    Explore Changelog
                  </a>
                </div>
              </div>

              {/* Right Column: Spec Highlights Cards */}
              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5 font-mono">
                <div className="p-4 sm:p-5 rounded-2xl bg-[#050608] border border-white/[0.08] space-y-1.5 group hover:border-[#ccff00]/40 transition-colors">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#ccff00] font-bold">01. CRYPTOGRAPHIC PARTITIONS</span>
                    <span className="text-zinc-500 text-[10px]">ISOLATED VPC</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Zero cross-tenant data leakage with cryptographic collection namespaces in PostgreSQL and Qdrant.
                  </p>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-[#050608] border border-white/[0.08] space-y-1.5 group hover:border-[#ccff00]/40 transition-colors">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#ccff00] font-bold">02. SUB-15MS L1 SEMANTIC CACHE</span>
                    <span className="text-zinc-500 text-[10px]">0 TOKENS</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    High-speed cosine similarity matching serving grounded answers at zero token consumption.
                  </p>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-[#050608] border border-white/[0.08] space-y-1.5 group hover:border-[#ccff00]/40 transition-colors">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#ccff00] font-bold">03. UNIVERSAL CLIENT SDKs</span>
                    <span className="text-zinc-500 text-[10px]">REACT · PYTHON · SSE</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Drop-in customer chat widgets, SSE token streaming, and direct engineering telemetry hotlines.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 7. Changelog Timeline Section ── */}
      <section id="changelog" className="w-full py-16 sm:py-24 relative z-10 border-t border-white/[0.04]">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 w-full space-y-10">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-[#ccff00] uppercase tracking-wider font-bold">PLATFORM RELEASES</span>
                <div className="h-px w-12 bg-[#ccff00]/40" />
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
                Changelog &amp; Updates
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400 font-mono max-w-md">
              Continuous performance improvements, streaming telemetry enhancements, and architectural releases.
            </p>
          </div>

          {/* Featured Release Showcase: Production-Grade Streaming Support */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-6 sm:p-8 lg:p-10 rounded-3xl bg-[#090a0f] border border-white/[0.08] relative overflow-hidden shadow-2xl">
            <div className="absolute -right-20 -top-20 w-72 h-72 bg-[#ccff00]/[0.06] rounded-full blur-3xl pointer-events-none" />

            <div className="lg:col-span-6 space-y-4 relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ccff00]/10 border border-[#ccff00]/30 text-[#ccff00] text-[11px] font-mono font-bold shadow-[0_0_12px_rgba(204,255,0,0.15)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ccff00] animate-ping" />
                <span>v1.0 PUBLICA · STREAM GATEWAY</span>
              </div>

              <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white tracking-tight leading-tight">
                Production-Grade SSE Streaming Support
              </h3>

              <p className="text-xs sm:text-sm text-zinc-400 font-sans leading-relaxed">
                Deployed zero-buffer Server-Sent Events (<code className="text-[#ccff00] bg-white/5 px-1.5 py-0.5 rounded font-mono text-xs">POST /v1/chat/stream</code>) with structured event frames, real-time citation payload emissions, client disconnect cancellation, and sub-12ms Time to First Token (TTFT).
              </p>

              <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono text-zinc-300 pt-1">
                <span className="px-3 py-1 rounded-xl bg-[#050608] border border-white/10 flex items-center gap-1.5">
                  <Zap size={13} className="text-[#ccff00]" />
                  <span>&lt;12ms TTFT</span>
                </span>
                <span className="px-3 py-1 rounded-xl bg-[#050608] border border-white/10 flex items-center gap-1.5">
                  <Radio size={13} className="text-[#ccff00]" />
                  <span>SSE Structured Frames</span>
                </span>
                <span className="px-3 py-1 rounded-xl bg-[#050608] border border-white/10 flex items-center gap-1.5">
                  <ShieldCheck size={13} className="text-[#ccff00]" />
                  <span>Disconnect Guard</span>
                </span>
              </div>
            </div>

            {/* Right Side: Professional Live Token Streamer Animation */}
            <div className="lg:col-span-6 w-full relative z-10">
              <StreamTokenAnimator />
            </div>
          </div>

          {/* Timeline Grid with Horizontal Connecting Line */}
          <div className="relative pt-6">
            {/* Horizontal Timeline Connector Bar */}
            <div className="absolute top-[31px] left-0 right-0 h-px bg-white/10 hidden lg:block" />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 relative z-10">
              {/* Item 1: Streaming Gateway */}
              <div className="space-y-4 group cursor-pointer">
                <div className="flex items-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#ccff00] shadow-[0_0_10px_#ccff00] ring-4 ring-[#ccff00]/20 transition-transform duration-300 group-hover:scale-125" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-[#ccff00] transition-colors duration-200 flex items-center gap-2">
                    <span>SSE Streaming</span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#ccff00]/20 text-[#ccff00] font-normal">v1.0</span>
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">
                    Production-grade Server-Sent Events with structured event protocol and zero client buffering.
                  </p>
                  <div className="text-[10px] font-mono text-zinc-500 uppercase font-semibold tracking-wider pt-1">
                    AUG 29, 2026
                  </div>
                </div>
              </div>

              {/* Item 2: Publica v1.0 */}
              <div className="space-y-4 group cursor-pointer">
                <div className="flex items-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-600 ring-4 ring-white/5 transition-all duration-300 group-hover:bg-[#ccff00] group-hover:shadow-[0_0_10px_#ccff00] group-hover:scale-125" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-[#ccff00] transition-colors duration-200">
                    Publica v1.0 GA
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">
                    PARS FORTUNA v1.0 Publica is live with multi-tenant partitioning, hybrid vector search, and client portal.
                  </p>
                  <div className="text-[10px] font-mono text-zinc-500 uppercase font-semibold tracking-wider pt-1">
                    AUG 28, 2026
                  </div>
                </div>
              </div>

              {/* Item 3 */}
              <div className="space-y-4 group cursor-pointer">
                <div className="flex items-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-600 ring-4 ring-white/5 transition-all duration-300 group-hover:bg-[#ccff00] group-hover:shadow-[0_0_10px_#ccff00] group-hover:scale-125" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-[#ccff00] transition-colors duration-200">
                    Sub-15ms Semantic Cache
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">
                    Integrated high-speed cosine similarity cache for zero-token grounded inference under 15ms.
                  </p>
                  <div className="text-[10px] font-mono text-zinc-500 uppercase font-semibold tracking-wider pt-1">
                    AUG 19, 2026
                  </div>
                </div>
              </div>

              {/* Item 4 */}
              <div className="space-y-4 group cursor-pointer">
                <div className="flex items-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-600 ring-4 ring-white/5 transition-all duration-300 group-hover:bg-[#ccff00] group-hover:shadow-[0_0_10px_#ccff00] group-hover:scale-125" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-[#ccff00] transition-colors duration-200">
                    Hybrid RAG Fusion
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">
                    Reciprocal rank fusion combining dense 1024-dim BGE-M3 embeddings with BM25 sparse keyword matching.
                  </p>
                  <div className="text-[10px] font-mono text-zinc-500 uppercase font-semibold tracking-wider pt-1">
                    AUG 13, 2026
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* View All Link */}
          <div className="pt-2">
            <a
              href="#architecture"
              className="inline-flex items-center gap-2 text-xs font-mono text-zinc-400 hover:text-[#ccff00] transition-colors duration-200 group cursor-pointer"
            >
              <span>View all platform release notes</span>
              <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
            </a>
          </div>
        </div>
      </section>

      {/* ── 8. FORTUNA High-Level Architecture Flow ── */}
      <section id="architecture" className="w-full py-24 sm:py-32 relative z-10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 w-full space-y-12">
          <div className="space-y-4 max-w-3xl">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-[#ccff00] uppercase tracking-wider font-bold">THE ARCHITECTURE</span>
              <div className="h-px w-16 bg-[#ccff00]/40" />
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
              The unified control plane for enterprise business AI.
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed font-mono">
              Ingests multi-source data, indexes private vector collections, and orchestrates live agent conversations with sub-15ms caching.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#07080d] p-6 sm:p-8 lg:p-12 relative overflow-hidden shadow-2xl w-full">
            {/* Subtle Neon Yellow Center Glow */}
            <div className="absolute right-1/4 bottom-10 w-96 h-96 bg-[#ccff00]/5 rounded-full blur-3xl pointer-events-none" />

            {/* Unified High-Precision Scalable SVG Flow Diagram */}
            <div className="w-full relative hidden md:block">
              <svg
                viewBox="0 0 1200 620"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-auto overflow-visible select-none"
              >
                {/* ── Left Ingestion Nodes (x = 40 to 240) ── */}
                {[
                  { y: 50, title: "PDFs & Documents", desc: "Markdown · DOCX · TXT" },
                  { y: 165, title: "PostgreSQL & SQL", desc: "Relational DB Sync" },
                  { y: 280, title: "Live Knowledge APIs", desc: "REST & Webhooks" },
                  { y: 395, title: "Support & CRM Logs", desc: "Zendesk · Intercom" },
                  { y: 510, title: "Tenant VPC Streams", desc: "Private Partition" },
                ].map((item, idx) => (
                  <g key={idx} transform={`translate(40, ${item.y})`}>
                    <rect
                      width="200"
                      height="58"
                      rx="18"
                      fill="#090a0f"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="1.2"
                    />
                    <rect x="16" y="16" width="26" height="26" rx="8" fill="#ccff00" fillOpacity="0.12" />
                    <circle cx="29" cy="29" r="4" fill="#ccff00" />
                    <text x="52" y="29" fill="#ffffff" fontSize="11" fontWeight="600" fontFamily="sans-serif">
                      {item.title}
                    </text>
                    <text x="52" y="44" fill="#8a8d9b" fontSize="9" fontFamily="monospace">
                      {item.desc}
                    </text>
                  </g>
                ))}

                {/* ── Connecting Bezier Paths: Left Sources -> FORTUNA Ingest (at x=450, y=309) ── */}
                <path id="path-L1" d="M 240 79 C 340 79, 370 309, 450 309" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" fill="none" />
                <path id="path-L2" d="M 240 194 C 340 194, 370 309, 450 309" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" fill="none" />
                <path id="path-L3" d="M 240 309 L 450 309" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" fill="none" />
                <path id="path-L4" d="M 240 424 C 340 424, 370 309, 450 309" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" fill="none" />
                <path id="path-L5" d="M 240 539 C 340 539, 370 309, 450 309" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" fill="none" />

                {/* ── Moving Transaction Dots (Left to Ingest) ── */}
                <circle r="3.5" fill="#ccff00"><animateMotion dur="2.4s" repeatCount="indefinite" path="M 240 79 C 340 79, 370 309, 450 309" /></circle>
                <circle r="3.5" fill="#ccff00"><animateMotion dur="2.4s" begin="0.5s" repeatCount="indefinite" path="M 240 194 C 340 194, 370 309, 450 309" /></circle>
                <circle r="3.5" fill="#ccff00"><animateMotion dur="2.4s" begin="1.0s" repeatCount="indefinite" path="M 240 309 L 450 309" /></circle>
                <circle r="3.5" fill="#ccff00"><animateMotion dur="2.4s" begin="1.5s" repeatCount="indefinite" path="M 240 424 C 340 424, 370 309, 450 309" /></circle>
                <circle r="3.5" fill="#ccff00"><animateMotion dur="2.4s" begin="2.0s" repeatCount="indefinite" path="M 240 539 C 340 539, 370 309, 450 309" /></circle>

                {/* ── Center Node 1: FORTUNA Ingest (at x=450, y=269) ── */}
                <g transform="translate(450, 269)">
                  <rect width="80" height="80" rx="22" fill="#090a0f" stroke="rgba(204,255,0,0.35)" strokeWidth="1.5" />
                  <g transform="translate(25, 18) scale(0.029)">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M 185 455 L 185 270 C 185 205 235 155 305 155 L 865 155 L 865 315 L 385 315 C 330 320 290 340 250 385 Z M 215 383 L 215 270 C 215 222 252 185 305 185 L 835 185 L 835 285 L 385 285 C 322 285 265 320 215 383 Z"
                      fill="#ccff00"
                    />
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M 195 1000 L 195 690 C 195 600 245 535 320 485 C 365 455 410 440 470 440 L 865 440 L 865 600 L 505 600 C 445 600 405 620 370 655 C 345 680 335 715 335 760 L 335 1000 Z M 225 970 L 225 690 C 225 612 268 558 337 512 C 377 485 420 470 470 470 L 835 470 L 835 570 C 436 570 384 592 349 634 C 319 670 305 710 305 760 L 305 970 Z"
                      fill="#ccff00"
                    />
                  </g>
                  <text x="40" y="98" fill="#ccff00" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle" letterSpacing="0.05em">
                    INGEST
                  </text>
                </g>

                {/* Horizontal Bridge 1 */}
                <path d="M 530 309 L 570 309" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" fill="none" />
                <circle r="3" fill="#ccff00"><animateMotion dur="1.0s" repeatCount="indefinite" path="M 530 309 L 570 309" /></circle>

                {/* ── Center Node 2: Neural & Vector Cluster Hub (at x=570, y=264) ── */}
                <g transform="translate(570, 264)">
                  <rect width="140" height="90" rx="22" fill="#090a0f" stroke="rgba(204,255,0,0.35)" strokeWidth="1.5" />
                  {/* 3 Cluster Inner Badges */}
                  <g transform="translate(14, 20)">
                    <rect width="32" height="34" rx="10" fill="#12141c" stroke="rgba(255,255,255,0.1)" />
                    <text x="16" y="21" fill="#ccff00" fontSize="9" fontWeight="bold" fontFamily="monospace" textAnchor="middle">BGE</text>
                  </g>
                  <g transform="translate(54, 20)">
                    <rect width="32" height="34" rx="10" fill="#12141c" stroke="rgba(255,255,255,0.1)" />
                    <text x="16" y="21" fill="#ccff00" fontSize="9" fontWeight="bold" fontFamily="monospace" textAnchor="middle">LLM</text>
                  </g>
                  <g transform="translate(94, 20)">
                    <rect width="32" height="34" rx="10" fill="#12141c" stroke="rgba(255,255,255,0.1)" />
                    <text x="16" y="21" fill="#ccff00" fontSize="9" fontWeight="bold" fontFamily="monospace" textAnchor="middle">VEC</text>
                  </g>
                  <text x="70" y="73" fill="#ffffff" fontSize="9.5" fontWeight="600" fontFamily="sans-serif" textAnchor="middle">
                    Vector &amp; Mesh
                  </text>
                  <text x="70" y="103" fill="#8a8d9b" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle" letterSpacing="0.05em">
                    CLUSTER
                  </text>
                </g>

                {/* Horizontal Bridge 2 */}
                <path d="M 710 309 L 750 309" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" fill="none" />
                <circle r="3" fill="#ccff00"><animateMotion dur="1.0s" begin="0.5s" repeatCount="indefinite" path="M 710 309 L 750 309" /></circle>

                {/* ── Center Node 3: FORTUNA Orchestrator (at x=750, y=269) ── */}
                <g transform="translate(750, 269)">
                  <rect width="80" height="80" rx="22" fill="#090a0f" stroke="rgba(204,255,0,0.35)" strokeWidth="1.5" />
                  <g transform="translate(25, 18) scale(0.029)">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M 185 455 L 185 270 C 185 205 235 155 305 155 L 865 155 L 865 315 L 385 315 C 330 320 290 340 250 385 Z M 215 383 L 215 270 C 215 222 252 185 305 185 L 835 185 L 835 285 L 385 285 C 322 285 265 320 215 383 Z"
                      fill="#ccff00"
                    />
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M 195 1000 L 195 690 C 195 600 245 535 320 485 C 365 455 410 440 470 440 L 865 440 L 865 600 L 505 600 C 445 600 405 620 370 655 C 345 680 335 715 335 760 L 335 1000 Z M 225 970 L 225 690 C 225 612 268 558 337 512 C 377 485 420 470 470 470 L 835 470 L 835 570 C 436 570 384 592 349 634 C 319 670 305 710 305 760 L 305 970 Z"
                      fill="#ccff00"
                    />
                  </g>
                  <text x="40" y="98" fill="#ccff00" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle" letterSpacing="0.05em">
                    ENGINE
                  </text>
                </g>

                {/* ── Connecting Bezier Paths: Orchestrator -> Right Agent Endpoints (at x=960) ── */}
                <path id="path-R1" d="M 830 309 C 900 309, 915 105, 960 105" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" fill="none" />
                <path id="path-R2" d="M 830 309 C 900 309, 915 241, 960 241" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" fill="none" />
                <path id="path-R3" d="M 830 309 C 900 309, 915 377, 960 377" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" fill="none" />
                <path id="path-R4" d="M 830 309 C 900 309, 915 513, 960 513" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" fill="none" />

                {/* ── Moving Transaction Dots (Orchestrator to Right Agents) ── */}
                <circle r="3.5" fill="#ccff00"><animateMotion dur="2.2s" repeatCount="indefinite" path="M 830 309 C 900 309, 915 105, 960 105" /></circle>
                <circle r="3.5" fill="#ccff00"><animateMotion dur="2.2s" begin="0.55s" repeatCount="indefinite" path="M 830 309 C 900 309, 915 241, 960 241" /></circle>
                <circle r="3.5" fill="#ccff00"><animateMotion dur="2.2s" begin="1.1s" repeatCount="indefinite" path="M 830 309 C 900 309, 915 377, 960 377" /></circle>
                <circle r="3.5" fill="#ccff00"><animateMotion dur="2.2s" begin="1.65s" repeatCount="indefinite" path="M 830 309 C 900 309, 915 513, 960 513" /></circle>

                {/* ── Right Output Agent Cards (x = 960 to 1160) ── */}
                {[
                  { y: 76, title: "Customer Care Bot", desc: "Live Grounded Chat" },
                  { y: 212, title: "Internal Ops AI", desc: "Employee Copilot" },
                  { y: 348, title: "WebSocket Hotline", desc: "Real-time SSE Stream" },
                  { y: 484, title: "Client SDK & API", desc: "Python / TS / REST" },
                ].map((item, idx) => (
                  <g key={idx} transform={`translate(960, ${item.y})`}>
                    <rect
                      width="200"
                      height="58"
                      rx="18"
                      fill="#090a0f"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="1.2"
                    />
                    <rect x="16" y="16" width="26" height="26" rx="8" fill="#ccff00" fillOpacity="0.12" />
                    <circle cx="29" cy="29" r="4" fill="#ccff00" />
                    <text x="52" y="29" fill="#ffffff" fontSize="11" fontWeight="600" fontFamily="sans-serif">
                      {item.title}
                    </text>
                    <text x="52" y="44" fill="#8a8d9b" fontSize="9" fontFamily="monospace">
                      {item.desc}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* Mobile Stacking Fallback View (Phones) */}
            <div className="grid grid-cols-1 gap-4 md:hidden font-mono text-xs">
              <div className="p-4 rounded-2xl bg-[#090a0f] border border-white/10 space-y-2">
                <div className="text-[#ccff00] font-bold text-[10px] uppercase">01. INGESTION SOURCES</div>
                <p className="text-zinc-300 text-[11px]">PDFs, Markdown, SQL Databases, REST Webhooks &amp; CRM Logs</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#090a0f] border border-[#ccff00]/30 space-y-2">
                <div className="text-[#ccff00] font-bold text-[10px] uppercase">02. NEURAL &amp; VECTOR CLUSTER</div>
                <p className="text-zinc-300 text-[11px]">BGE-M3 (1024-dim) + BM25 Sparse + Qdrant Vector HNSW</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#090a0f] border border-white/10 space-y-2">
                <div className="text-[#ccff00] font-bold text-[10px] uppercase">03. AGENT DELIVERY</div>
                <p className="text-zinc-300 text-[11px]">Customer Care Bots, Operations Copilot, WebSocket &amp; SDK</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 7. Pricing Preview Section ── */}
      <section id="pricing" className="w-full py-24 border-t border-white/[0.05] relative z-10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 w-full space-y-14">
          <div className="text-center space-y-3">
            <div className="flex items-center justify-center gap-2 text-xs font-mono text-[#ccff00]">
              <span>—</span>
              <span>SUBSCRIPTION TIERS</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Transparent, Predictable Compute
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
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
                  "p-6 sm:p-7 rounded-3xl border flex flex-col justify-between space-y-6 transition-all duration-300 ease-out hover:-translate-y-1 relative overflow-hidden",
                  tier.recommended
                    ? "bg-[#0b0d14] border-[#ccff00]/50 shadow-[0_0_30px_rgba(204,255,0,0.12)]"
                    : "bg-[#090a0f] border-white/10 hover:border-white/20"
                )}
              >
                {tier.recommended && (
                  <div className="absolute top-4 right-4">
                    <span className="px-2 py-0.5 rounded text-[8px] font-bold bg-[#ccff00] text-[#050608] uppercase font-mono">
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
                    <div className="text-[#ccff00] font-semibold">{tier.queries}</div>
                    <div className="text-zinc-400">{tier.tokens}</div>
                    <div className="text-zinc-500 text-[11px] leading-tight pt-1">{tier.features}</div>
                  </div>
                </div>

                <button
                  onClick={() => onOpenAuth("signup")}
                  className={cn(
                    "w-full py-2.5 rounded-xl font-semibold text-xs transition-all duration-300 ease-out hover:scale-[1.02] active:scale-[0.98] cursor-pointer font-mono",
                    tier.recommended
                      ? "bg-[#ccff00] hover:bg-[#d9ff33] text-[#050608] font-bold shadow-md"
                      : "bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-white hover:text-[#ccff00]"
                  )}
                >
                  Select Tier
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 8. FAQ Section ── */}
      <section id="faq" className="w-full py-24 sm:py-28 border-t border-white/[0.05] relative z-10">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 w-full">
          <div className="max-w-3xl mx-auto w-full">
            {/* Top Centered FAQ Pill Badge with Connector Line */}
            <div className="flex flex-col items-center mb-8">
              <div className="px-3.5 py-1 rounded-full border border-[#ccff00]/30 bg-[#090a0f] text-[10px] font-mono font-bold text-[#ccff00] uppercase tracking-widest shadow-[0_0_15px_rgba(204,255,0,0.15)]">
                FAQ
              </div>
              <div className="w-px h-6 bg-gradient-to-b from-[#ccff00]/40 to-transparent mt-1" />
            </div>

            {/* Large Centered Headline */}
            <div className="text-center mb-14">
              <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
                Your questions, answered.
              </h2>
            </div>

            {/* FAQ Accordion List */}
            <div className="space-y-4">
              {faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={idx}
                    className={cn(
                      "rounded-2xl border transition-all duration-300 ease-in-out overflow-hidden bg-[#090a0f]",
                      isOpen ? "border-[#ccff00]/40 shadow-[0_0_20px_rgba(204,255,0,0.08)]" : "border-white/10 hover:border-white/20"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 cursor-pointer transition-colors duration-200"
                    >
                      <span className="font-bold text-white text-sm sm:text-base tracking-tight">
                        {faq.q}
                      </span>
                      <div className={cn(
                        "w-6 h-6 rounded-full border border-[#ccff00]/20 text-[#ccff00] flex items-center justify-center shrink-0 transition-transform duration-300 ease-out",
                        isOpen ? "rotate-180 border-[#ccff00]/50" : "rotate-0"
                      )}>
                        {isOpen ? <Minus size={14} /> : <Plus size={14} />}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-5 sm:px-6 pb-6 pt-1 text-xs sm:text-sm text-zinc-400 font-mono leading-relaxed border-t border-white/[0.04] animate-fadeIn">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── 9. Final Dramatic CTA & Giant Typographic Footer ── */}
      <footer className="w-full relative z-10 pt-24 sm:pt-28 pb-0 overflow-hidden border-t border-white/[0.06] bg-[#050608]">
        {/* Center CTA Block */}
        <div className="max-w-2xl mx-auto text-center space-y-6 px-6 sm:px-8">
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed font-mono">
            Every millisecond of latency is a lost customer. Give your team the isolated, grounded AI infrastructure to act before it costs you.
          </p>

          <div>
            <button
              onClick={onLaunchConsole}
              className="px-8 py-3.5 rounded-xl bg-[#ccff00] hover:bg-[#d9ff33] text-[#050608] font-bold text-xs transition-all duration-300 ease-out shadow-[0_0_25px_rgba(204,255,0,0.3)] hover:shadow-[0_0_35px_rgba(204,255,0,0.5)] hover:scale-[1.02] active:scale-[0.98] cursor-pointer font-mono"
            >
              Deploy Console →
            </button>
          </div>
        </div>

        {/* Secondary Links Row & Copyright */}
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 pt-20 sm:pt-24 pb-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs font-mono text-zinc-400">
          <div className="flex flex-wrap items-center gap-6">
            <a href="#about" className="hover:text-white transition-colors duration-200">
              <span className="text-[#ccff00] mr-1">—</span>About
            </a>
            <a href="#mission" className="hover:text-white transition-colors duration-200">
              <span className="text-[#ccff00] mr-1">—</span>Mission
            </a>
            <a href="#caching" className="hover:text-white transition-colors duration-200">
              <span className="text-[#ccff00] mr-1">—</span>Caching
            </a>
            <a href="#architecture" className="hover:text-white transition-colors duration-200">
              <span className="text-[#ccff00] mr-1">—</span>Architecture
            </a>
            <a href="#pricing" className="hover:text-white transition-colors duration-200">
              <span className="text-[#ccff00] mr-1">—</span>Pricing
            </a>
            <a href="#faq" className="hover:text-white transition-colors duration-200">
              <span className="text-[#ccff00] mr-1">—</span>FAQ
            </a>
            <button onClick={onLaunchConsole} className="hover:text-white transition-colors duration-200 cursor-pointer">
              <span className="text-[#ccff00] mr-1">—</span>Console
            </button>
          </div>

          <div className="text-zinc-600 text-[11px]">
            © 2026 Pars Fortuna, Inc. All rights reserved.
          </div>
        </div>

        {/* GIANT EDGE-TO-EDGE "FORTUNA" TYPOGRAPHY */}
        <div className="w-full flex justify-center items-end select-none pointer-events-none overflow-hidden pt-4">
          <span className="text-[17vw] sm:text-[18vw] lg:text-[19vw] font-black tracking-tight leading-[0.82] text-transparent bg-clip-text bg-gradient-to-b from-white via-zinc-200 to-zinc-800/20 uppercase">
            FORTUNA
          </span>
        </div>
      </footer>
    </div>
  );
}
