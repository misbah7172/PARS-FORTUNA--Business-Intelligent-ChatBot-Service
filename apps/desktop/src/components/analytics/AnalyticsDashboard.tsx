import { useState } from "react";
import { cn } from "@/lib/utils";
import { useCacheStats } from "@/hooks/useApi";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Zap,
  Database,
  DollarSign,
  AlertTriangle,
  Activity,
  Calendar,
  Sparkles,
  Layers,
  RefreshCw,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

export function AnalyticsDashboard() {
  const [timeRange, setTimeRange] = useState("7d");
  const { stats, loading, refresh } = useCacheStats(timeRange);

  const exactHits = stats?.exact?.hits ?? 0;
  const exactMisses = stats?.exact?.misses ?? 0;
  const semanticHits = stats?.semantic?.hits ?? 0;
  const semanticMisses = stats?.semantic?.misses ?? 0;

  const totalRequests = stats?.totalRequests ?? (exactHits + exactMisses + semanticHits + semanticMisses);
  const totalHits = stats?.totalHits ?? (exactHits + semanticHits);
  const cacheMisses = stats?.cacheMisses ?? (exactMisses + semanticMisses);
  const cacheHitRate = stats?.cacheHitRate !== undefined 
    ? Math.round(stats.cacheHitRate * 100) 
    : (totalRequests > 0 ? Math.round((totalHits / totalRequests) * 100) : 0);

  const totalTokens = stats?.totalTokens ?? 0;
  const inputTokens = stats?.inputTokens ?? 0;
  const outputTokens = stats?.outputTokens ?? 0;
  const estimatedCost = stats?.estimatedCost ?? 0;
  const avgLatencyMs = stats?.avgLatencyMs ?? 0;

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-background p-6 lg:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BarChart3 className="text-primary" size={24} /> System Analytics & Metrics
          </h1>
          <p className="text-xs lg:text-sm text-muted-foreground mt-1">
            Real-time latency breakdown, token usage, cache hit rate, and cost tracking
          </p>
        </div>

        {/* Time Selector */}
        <div className="flex items-center gap-1.5 p-1 rounded-lg border border-border bg-card self-start sm:self-auto shadow-2xs">
          {[
            { id: "24h", label: "24 Hours" },
            { id: "7d", label: "7 Days" },
            { id: "30d", label: "30 Days" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTimeRange(t.id)}
              className={cn(
                "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                timeRange === t.id
                  ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Primary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Card 1: Total Requests */}
        <div className="p-6 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Total Requests</span>
            <button onClick={refresh} className="p-1 rounded-md text-muted-foreground hover:text-foreground">
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
          <div>
            <div className="text-3xl font-extrabold tracking-tight text-foreground">
              {totalRequests.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Active queries & RAG lookups
            </p>
          </div>
        </div>

        {/* Card 2: Cache Hit Rate */}
        <div className="p-6 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Cache Hit Rate</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <TrendingUp size={11} /> {cacheHitRate}%
            </span>
          </div>
          <div>
            <div className="text-3xl font-extrabold tracking-tight text-foreground">
              {cacheHitRate}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Exact ({exactHits}) & Semantic ({semanticHits}) hits
            </p>
          </div>
        </div>

        {/* Card 3: Cache Misses */}
        <div className="p-6 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between space-y-4 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Cache Misses</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
              {cacheMisses}
            </span>
          </div>
          <div>
            <div className="text-3xl font-extrabold tracking-tight text-foreground">
              {cacheMisses}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Computed through full RAG pipeline
            </p>
          </div>
        </div>
      </div>

      {/* Secondary Metric Cards: Cost, Tokens & Latency */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {/* Cost Tracking Card */}
        <div className="p-6 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <DollarSign size={14} className="text-emerald-500" /> Estimated Cost
            </span>
            <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
              Real-time Ledger
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              ${estimatedCost.toFixed(4)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Estimated LLM provider spend
            </p>
          </div>
        </div>

        {/* Token Usage Card */}
        <div className="p-6 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <Zap size={14} className="text-amber-500" /> Total Tokens
            </span>
            <span className="text-[10px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
              In: {inputTokens.toLocaleString()} | Out: {outputTokens.toLocaleString()}
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {totalTokens.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Tokens processed across providers
            </p>
          </div>
        </div>

        {/* Avg Latency Card */}
        <div className="p-6 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <Activity size={14} className="text-blue-500" /> Avg Latency
            </span>
            <span className="text-[10px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
              Pipeline Speed
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {avgLatencyMs > 0 ? `${(avgLatencyMs / 1000).toFixed(2)}s` : "0s"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Average response time per request
            </p>
          </div>
        </div>
      </div>

      {/* Cache Performance Card */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm lg:text-base font-bold text-foreground">
              Multi-Level Cache Performance
            </h3>
            <p className="text-xs text-muted-foreground">
              Hits vs Misses across L1 Exact (Redis) and L2 Semantic (Qdrant) cache tiers
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl border border-border/60 bg-muted/20">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-foreground">L1 Exact Cache (Redis)</span>
              <span className="text-muted-foreground">{exactHits} hits / {exactMisses} misses</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
              <div
                className="bg-primary h-2 rounded-full transition-all"
                style={{ width: `${(exactHits + exactMisses) > 0 ? (exactHits / (exactHits + exactMisses)) * 100 : 0}%` }}
              />
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border/60 bg-muted/20">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-foreground">L2 Semantic Cache (Qdrant)</span>
              <span className="text-muted-foreground">{semanticHits} hits / {semanticMisses} misses</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
              <div
                className="bg-emerald-500 h-2 rounded-full transition-all"
                style={{ width: `${(semanticHits + semanticMisses) > 0 ? (semanticHits / (semanticHits + semanticMisses)) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
