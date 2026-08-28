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
} from "lucide-react";

// Custom Letter Scramble Decryption Hook
function useScrambleText(targetText: string, delay: number = 80, speed: number = 30) {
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

  // Controlled Step & Horizontal Card Pinner
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [translateX, setTranslateX] = useState(0);
  const [scrollPercent, setScrollPercent] = useState(0);
  const horizontalSectionRef = useRef<HTMLDivElement>(null);
  const cardsTrackRef = useRef<HTMLDivElement>(null);
  const isScrollingRef = useRef(false);

  // Wheel listener: when viewport is on the cards section, scroll wheel steps cards 1-by-1
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const section = horizontalSectionRef.current;
      const track = cardsTrackRef.current;
      if (!section || !track) return;

      const rect = section.getBoundingClientRect();
      // Active when section is prominent in the viewport
      const isSectionInMiddle = rect.top <= 120 && rect.bottom >= window.innerHeight - 120;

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
          }, 400);
        }
        // When activeCardIndex === totalCards - 1, allows natural vertical scroll down
      } else if (e.deltaY < 0) {
        // Scrolling Up (Previous Card)
        if (activeCardIndex > 0) {
          e.preventDefault();
          if (isScrollingRef.current) return;
          isScrollingRef.current = true;
          setActiveCardIndex((prev) => Math.max(prev - 1, 0));
          setTimeout(() => {
            isScrollingRef.current = false;
          }, 400);
        }
        // When activeCardIndex === 0, allows natural vertical scroll up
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

  return (
    <div className="min-h-screen bg-[#07080b] text-[#f4f4f6] selection:bg-[#ec4899]/30 selection:text-white relative overflow-x-hidden font-['Google_Sans',sans-serif]">
      {/* ── Background Subtle Center Radial Glow ── */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_35%,rgba(219,39,119,0.06),rgba(7,8,11,0))] pointer-events-none z-0" />
      <div className="fixed inset-0 bg-tech-grid opacity-25 pointer-events-none z-0" />

      {/* ── 1. Minimal Fixed Top Navigation ── */}
      <header className="fixed top-0 left-0 right-0 z-50 w-full px-6 lg:px-16 py-5 flex items-center justify-between backdrop-blur-md bg-[#07080b]/85 border-b border-white/[0.04]">
        {/* Left Link */}
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 hover:text-white transition-colors">
          <a href="#about" className="flex items-center gap-2 cursor-pointer">
            <span className="text-[#ec4899]">→</span>
            <span>About</span>
          </a>
        </div>

        {/* Center Minimal Geometric Brand Mark */}
        <div className="flex items-center gap-3">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="text-white">
            <path
              d="M12 3L21 19H3L12 3Z"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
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
            className="px-5 py-2 rounded-xl bg-white text-[#07080b] hover:bg-zinc-200 font-semibold text-xs transition-all shadow-[0_0_20px_rgba(255,255,255,0.15)] cursor-pointer"
          >
            {activeTenant ? "Launch Console" : "Book a Demo"}
          </button>
        </div>
      </header>

      {/* ── 2. Full-Screen Hero Section (Screenshot Match) ── */}
      <section className="relative z-10 min-h-[calc(100vh-80px)] px-6 lg:px-16 max-w-7xl mx-auto flex flex-col justify-between pt-28 pb-16">
        {/* Huge Full-Screen Headline */}
        <div className="my-auto py-8">
          <h1 className="text-6xl sm:text-7xl md:text-[96px] lg:text-[116px] xl:text-[126px] font-bold tracking-tight leading-[1.02] text-white">
            <span className="block text-white">
              {headlineLine1}
            </span>
            <span className="block text-transparent bg-clip-text bg-gradient-to-b from-[#fce7f3] via-[#fbcfe8] to-[#f472b6]">
              {headlineLine2}
            </span>
          </h1>
        </div>

        {/* Bottom Hero Information Row */}
        <div id="about" className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end border-t border-white/[0.06] pt-10 text-xs font-mono">
          {/* Left Metadata Description */}
          <div className="md:col-span-7 space-y-2">
            <div className="flex items-center gap-2 text-[#ec4899] font-bold text-[11px]">
              <span>—</span>
              <span>ABOUT FORTUNA</span>
            </div>
            <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed max-w-lg font-mono">
              Pars Fortuna watches and isolates enterprise knowledge in dedicated vector VPC partitions. High-throughput hybrid retrieval with sub-15ms semantic caching.
            </p>
          </div>

          {/* Right Uptime / VPC Badge */}
          <div className="md:col-span-5 flex md:justify-end items-center gap-2 text-zinc-400 font-mono text-xs">
            <span>99.99% GROUNDED UPTIME</span>
            <span className="text-[#ec4899] font-bold">←</span>
          </div>
        </div>
      </section>

      {/* ── 3. Sticky Horizontal Scrolling Cache Cards Section ── */}
      <section
        ref={horizontalSectionRef}
        className="relative h-[400vh] z-20"
      >
        {/* Pinned Sticky Viewport */}
        <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-center px-6 lg:px-16 bg-[#07080b]/98 backdrop-blur-2xl border-y border-white/[0.05]">
          {/* Header Inside Sticky Section */}
          <div className="max-w-7xl mx-auto w-full mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-mono text-[#ec4899]">
                <span>—</span>
                <span>INTELLIGENT CACHING PIPELINE</span>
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
                  className="p-1.5 rounded-lg border border-white/10 hover:border-pink-500/40 text-zinc-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
                  title="Previous Card"
                >
                  ←
                </button>
                <button
                  type="button"
                  disabled={activeCardIndex === 3}
                  onClick={() => setActiveCardIndex((prev) => Math.min(prev + 1, 3))}
                  className="p-1.5 rounded-lg border border-white/10 hover:border-pink-500/40 text-zinc-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
                  title="Next Card"
                >
                  →
                </button>
              </div>

              <div className="w-20 h-1 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="bg-[#ec4899] h-full transition-all duration-300 ease-out"
                  style={{ width: `${((activeCardIndex + 1) / 4) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Horizontal Track Container */}
          <div className="max-w-7xl mx-auto w-full overflow-visible">
            <div
              ref={cardsTrackRef}
              className="flex gap-8 transition-transform duration-500 ease-out pr-48"
              style={{
                transform: `translateX(-${translateX}px)`,
              }}
            >
              {/* Card 1: L1 Semantic Memory */}
              <div className="w-[85vw] sm:w-[500px] shrink-0 p-9 rounded-3xl bg-[#0c0d12] border border-white/10 hover:border-pink-500/40 transition-all space-y-6 shadow-2xl relative overflow-hidden">
                <div className="w-11 h-11 rounded-2xl bg-pink-500/10 border border-pink-500/20 text-[#ec4899] flex items-center justify-center">
                  <Zap size={22} />
                </div>
                <div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    L1 Semantic Memory
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2.5 leading-relaxed">
                    Evaluates cosine distance between incoming prompts and previously synthesized answers. Instant &lt;15ms delivery for 0 token cost.
                  </p>
                </div>

                {/* Telemetry Metric Box */}
                <div className="p-5 rounded-2xl bg-[#07080b] border border-white/[0.06] flex items-center justify-between text-xs font-mono">
                  <div className="space-y-1">
                    <span className="text-[10px] text-zinc-500 block uppercase">SIMILARITY THRESHOLD</span>
                    <span className="text-[#ec4899] font-bold text-sm">COSINE ≥ 0.95</span>
                  </div>
                  <div className="space-y-1 text-right">
                    <span className="text-[10px] text-zinc-500 block uppercase">RESPONSE TIME</span>
                    <span className="text-emerald-400 font-bold text-sm">12.4ms</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Query Deduplication */}
              <div className="w-[85vw] sm:w-[500px] shrink-0 p-9 rounded-3xl bg-[#0c0d12] border border-white/10 hover:border-pink-500/40 transition-all space-y-6 shadow-2xl relative overflow-hidden">
                <div className="w-11 h-11 rounded-2xl bg-pink-500/10 border border-pink-500/20 text-[#ec4899] flex items-center justify-center">
                  <Layers size={22} />
                </div>
                <div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    Query Deduplication
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2.5 leading-relaxed">
                    Identical customer inquiries across your web app bypass redundant vector search passes, cutting model compute costs by over 80%.
                  </p>
                </div>

                {/* Telemetry Grid */}
                <div className="grid grid-cols-3 gap-3 text-center text-xs font-mono">
                  <div className="p-3.5 rounded-xl bg-[#07080b] border border-white/[0.06]">
                    <span className="text-[9px] text-zinc-500 block uppercase">CPU QUEUE</span>
                    <span className="text-white font-bold">0ms</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#07080b] border border-pink-500/20">
                    <span className="text-[9px] text-zinc-500 block uppercase">TOKENS SAVED</span>
                    <span className="text-[#ec4899] font-bold">98.4%</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#07080b] border border-white/[0.06]">
                    <span className="text-[9px] text-zinc-500 block uppercase">HIT RATIO</span>
                    <span className="text-emerald-400 font-bold">94.2%</span>
                  </div>
                </div>
              </div>

              {/* Card 3: L2 Redis Multi-Tenant Partition */}
              <div className="w-[85vw] sm:w-[500px] shrink-0 p-9 rounded-3xl bg-[#0c0d12] border border-white/10 hover:border-pink-500/40 transition-all space-y-6 shadow-2xl relative overflow-hidden">
                <div className="w-11 h-11 rounded-2xl bg-pink-500/10 border border-pink-500/20 text-[#ec4899] flex items-center justify-center">
                  <Database size={22} />
                </div>
                <div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    L2 Redis Partition
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2.5 leading-relaxed">
                    Persistent key-value caching partitioned by tenant UUID. Zero cross-company key collision or cache pollution.
                  </p>
                </div>

                {/* Key-Value Block */}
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

              {/* Card 4: Novel Query Grounding */}
              <div className="w-[85vw] sm:w-[500px] shrink-0 p-9 rounded-3xl bg-[#0c0d12] border border-white/10 hover:border-pink-500/40 transition-all space-y-6 shadow-2xl relative overflow-hidden">
                <div className="w-11 h-11 rounded-2xl bg-pink-500/10 border border-pink-500/20 text-[#ec4899] flex items-center justify-center">
                  <Bot size={22} />
                </div>
                <div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    Deep Vector Grounding
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2.5 leading-relaxed">
                    When cache misses occur, the pipeline triggers dense BGE-M3 (1024-dim) vector retrieval + BM25 reciprocal reranking.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-[#07080b] border border-white/[0.06] flex items-center justify-between text-xs font-mono">
                  <span className="text-zinc-400">Qdrant Vector Cluster</span>
                  <span className="text-emerald-400 font-bold text-sm">100% Grounded</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. Flow & Infrastructure Architecture Tree (Screenshot Match with Animated Transaction Dots) ── */}
      <section id="flow" className="py-32 px-6 lg:px-16 max-w-7xl mx-auto relative z-10">
        <div className="rounded-3xl border border-white/10 bg-[#0a0b10] p-6 sm:p-12 lg:p-16 relative overflow-hidden shadow-2xl">
          {/* Subtle Pink Center Glow */}
          <div className="absolute right-1/4 bottom-10 w-96 h-96 bg-pink-600/10 rounded-full blur-3xl pointer-events-none" />

          {/* SVG Animated Connector Bezier Paths & Traveling Dots */}
          <div className="relative w-full min-h-[580px] hidden md:block">
            <svg
              viewBox="0 0 1100 560"
              fill="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {/* ── Left-to-Center Connecting Bezier Curves ── */}
              {/* Path L1: Hermes -> Ingest */}
              <path
                id="curve-L1"
                d="M 230 65 C 330 65, 360 280, 440 280"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.5"
                fill="none"
              />
              {/* Path L2: Receiver -> Ingest */}
              <path
                id="curve-L2"
                d="M 230 172 C 330 172, 360 280, 440 280"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.5"
                fill="none"
              />
              {/* Path L3: API -> Ingest */}
              <path
                id="curve-L3"
                d="M 230 280 L 440 280"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.5"
                fill="none"
              />
              {/* Path L4: Neural -> Ingest */}
              <path
                id="curve-L4"
                d="M 230 388 C 330 388, 360 280, 440 280"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.5"
                fill="none"
              />
              {/* Path L5: Pro Agent -> Ingest */}
              <path
                id="curve-L5"
                d="M 230 495 C 330 495, 360 280, 440 280"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.5"
                fill="none"
              />

              {/* ── Center Mesh Horizontal Bridges ── */}
              <path
                d="M 505 280 L 535 280"
                stroke="rgba(255,255,255,0.15)"
                strokeWidth="1.5"
                fill="none"
              />
              <path
                d="M 675 280 L 705 280"
                stroke="rgba(255,255,255,0.15)"
                strokeWidth="1.5"
                fill="none"
              />

              {/* ── Center-to-Right Connecting Bezier Curves ── */}
              {/* Path R1: Orchestrator -> Agent 1 */}
              <path
                id="curve-R1"
                d="M 770 280 C 845 280, 875 105, 955 105"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.5"
                fill="none"
              />
              {/* Path R2: Orchestrator -> Agent 2 */}
              <path
                id="curve-R2"
                d="M 770 280 C 845 280, 880 220, 955 220"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.5"
                fill="none"
              />
              {/* Path R3: Orchestrator -> Agent 3 */}
              <path
                id="curve-R3"
                d="M 770 280 C 845 280, 880 340, 955 340"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.5"
                fill="none"
              />
              {/* Path R4: Orchestrator -> Agent 4 */}
              <path
                id="curve-R4"
                d="M 770 280 C 845 280, 875 455, 955 455"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.5"
                fill="none"
              />

              {/* ── Animated Moving Transaction Dots (Left to Center) ── */}
              <circle r="3.5" fill="#ec4899" className="shadow-lg">
                <animateMotion dur="2.4s" repeatCount="indefinite" path="M 230 65 C 330 65, 360 280, 440 280" />
              </circle>
              <circle r="3.5" fill="#ec4899" className="shadow-lg">
                <animateMotion dur="2.4s" begin="0.5s" repeatCount="indefinite" path="M 230 172 C 330 172, 360 280, 440 280" />
              </circle>
              <circle r="3.5" fill="#ec4899" className="shadow-lg">
                <animateMotion dur="2.4s" begin="1.0s" repeatCount="indefinite" path="M 230 280 L 440 280" />
              </circle>
              <circle r="3.5" fill="#ec4899" className="shadow-lg">
                <animateMotion dur="2.4s" begin="1.4s" repeatCount="indefinite" path="M 230 388 C 330 388, 360 280, 440 280" />
              </circle>
              <circle r="3.5" fill="#ec4899" className="shadow-lg">
                <animateMotion dur="2.4s" begin="1.8s" repeatCount="indefinite" path="M 230 495 C 330 495, 360 280, 440 280" />
              </circle>

              {/* Center Bridge Moving Dots */}
              <circle r="3" fill="#ec4899">
                <animateMotion dur="1.2s" repeatCount="indefinite" path="M 505 280 L 535 280" />
              </circle>
              <circle r="3" fill="#ec4899">
                <animateMotion dur="1.2s" begin="0.6s" repeatCount="indefinite" path="M 675 280 L 705 280" />
              </circle>

              {/* ── Animated Moving Transaction Dots (Center to Right Agents) ── */}
              <circle r="3.5" fill="#ec4899" className="shadow-lg">
                <animateMotion dur="2.2s" repeatCount="indefinite" path="M 770 280 C 845 280, 875 105, 955 105" />
              </circle>
              <circle r="3.5" fill="#ec4899" className="shadow-lg">
                <animateMotion dur="2.2s" begin="0.55s" repeatCount="indefinite" path="M 770 280 C 845 280, 880 220, 955 220" />
              </circle>
              <circle r="3.5" fill="#ec4899" className="shadow-lg">
                <animateMotion dur="2.2s" begin="1.1s" repeatCount="indefinite" path="M 770 280 C 845 280, 880 340, 955 340" />
              </circle>
              <circle r="3.5" fill="#ec4899" className="shadow-lg">
                <animateMotion dur="2.2s" begin="1.65s" repeatCount="indefinite" path="M 770 280 C 845 280, 875 455, 955 455" />
              </circle>

              {/* Entry Node Port Indicators on Right Agents */}
              <circle cx="955" cy="105" r="3.5" fill="#ec4899" />
              <circle cx="955" cy="220" r="3.5" fill="#ec4899" />
              <circle cx="955" cy="340" r="3.5" fill="#ec4899" />
              <circle cx="955" cy="455" r="3.5" fill="#ec4899" />
            </svg>

            {/* HTML Nodes Overlay Placed over the Diagram */}
            <div className="absolute inset-0 flex items-center justify-between pointer-events-auto">
              {/* Left Column Input Cards */}
              <div className="flex flex-col justify-between h-[510px] w-48 font-mono text-xs z-10">
                {[
                  { title: "Hermes", icon: Layers },
                  { title: "Receiver", icon: FileText },
                  { title: "API", icon: Server },
                  { title: "Neural", icon: Cpu },
                  { title: "Pro Agent", icon: ShieldCheck },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl bg-[#07080b] border border-white/10 hover:border-pink-500/40 text-zinc-300 hover:text-white transition-all flex items-center gap-3 shadow-md"
                  >
                    <item.icon size={15} className="text-[#ec4899]" />
                    <span className="text-[11px] font-semibold">{item.title}</span>
                  </div>
                ))}
              </div>

              {/* Center Core Engine (Ingest ➔ LLM/Vector Cluster ➔ Orchestrator) */}
              <div className="flex items-center gap-6 z-10">
                {/* Box 1: Fortuna Ingest */}
                <div className="flex flex-col items-center gap-2">
                  <div className="w-16 h-16 rounded-2xl bg-[#07080b] border border-white/15 flex items-center justify-center text-white shadow-xl">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 3L21 19H3L12 3Z"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <span className="font-mono text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                    Ingest
                  </span>
                </div>

                {/* Box 2: Models & Clusters Hub */}
                <div className="flex flex-col items-center gap-2">
                  <div className="p-3.5 rounded-2xl bg-[#07080b] border border-pink-500/30 shadow-[0_0_25px_rgba(236,72,153,0.15)] flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-zinc-900 border border-white/10 text-zinc-300" title="BGE-M3 Dense Embedding">
                      <Cpu size={16} className="text-[#ec4899]" />
                    </div>
                    <div className="p-2 rounded-xl bg-zinc-900 border border-white/10 text-zinc-300" title="LLMs & Model Router">
                      <Sparkles size={16} className="text-[#ec4899]" />
                    </div>
                    <div className="p-2 rounded-xl bg-zinc-900 border border-white/10 text-zinc-300" title="Qdrant Vector Cluster">
                      <Database size={16} className="text-[#ec4899]" />
                    </div>
                  </div>
                  <span className="font-mono text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                    LLMs &amp; Mesh
                  </span>
                </div>

                {/* Box 3: Fortuna Orchestrator */}
                <div className="flex flex-col items-center gap-2">
                  <div className="w-16 h-16 rounded-2xl bg-[#07080b] border border-white/15 flex items-center justify-center text-white shadow-xl">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 3L21 19H3L12 3Z"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <span className="font-mono text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                    Orchestrator
                  </span>
                </div>
              </div>

              {/* Right Column Agent Cards */}
              <div className="flex flex-col justify-between h-[480px] w-44 font-mono text-xs z-10">
                {[
                  { title: "Agent", sub: "Support" },
                  { title: "Agent", sub: "Operations" },
                  { title: "Agent", sub: "Stream API" },
                  { title: "Agent", sub: "Hotline" },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl bg-[#07080b] border border-white/10 hover:border-pink-500/40 text-zinc-300 hover:text-white transition-all flex items-center gap-3 shadow-md justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <Bot size={15} className="text-[#ec4899]" />
                      <span className="text-[11px] font-semibold">{item.title}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Mobile Fallback Grid (Visible on small screens) */}
          <div className="grid grid-cols-1 gap-4 md:hidden font-mono text-xs">
            <div className="p-4 rounded-2xl bg-[#07080b] border border-white/10 space-y-2">
              <div className="text-[#ec4899] font-bold text-[10px] uppercase">01. INGESTION</div>
              <p className="text-zinc-400 text-[11px]">Hermes, SQL, API Gateway, Neural &amp; Tenant Streams</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#07080b] border border-pink-500/30 space-y-2">
              <div className="text-[#ec4899] font-bold text-[10px] uppercase">02. CORE MESH</div>
              <p className="text-zinc-400 text-[11px]">BGE-M3 (1024-dim) + Qdrant Vector Cluster + LLMs</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#07080b] border border-white/10 space-y-2">
              <div className="text-[#ec4899] font-bold text-[10px] uppercase">03. AGENT DELIVERY</div>
              <p className="text-zinc-400 text-[11px]">Customer Care, Operations AI, Stream API, WebSocket</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. Pricing Preview Section (Concise & Minimal) ── */}
      <section id="pricing" className="py-24 px-6 lg:px-16 max-w-7xl mx-auto relative z-10 border-t border-white/[0.05]">
        <div className="text-center space-y-3 mb-14">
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
                "p-7 rounded-3xl border flex flex-col justify-between space-y-6 transition-all relative overflow-hidden",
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
                  <div className="text-zinc-500 text-[11px] leading-tight pt-1">{tier.features}</div>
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
        {/* Center CTA Block */}
        <div className="max-w-2xl mx-auto text-center space-y-6 px-6">
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed font-mono">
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
        <div className="max-w-7xl mx-auto px-6 lg:px-16 pt-24 pb-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs font-mono text-zinc-400">
          <div className="flex flex-wrap items-center gap-6">
            <a href="#about" className="hover:text-white transition-colors">
              <span className="text-[#ec4899] mr-1">—</span>About
            </a>
            <a href="#flow" className="hover:text-white transition-colors">
              <span className="text-[#ec4899] mr-1">—</span>Architecture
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
          <span className="text-[17vw] sm:text-[18vw] lg:text-[19vw] font-black tracking-tight leading-[0.82] text-transparent bg-clip-text bg-gradient-to-b from-white via-zinc-200 to-zinc-800/20 uppercase">
            FORTUNA
          </span>
        </div>
      </footer>
    </div>
  );
}
