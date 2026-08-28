import React from "react";
import { cn } from "@/lib/utils";
import type { ClientDocument } from "@/types";
import {
  UploadCloud,
  FileText,
  Scissors,
  Cpu,
  CheckCircle2,
  Loader2,
  X,
  Layers,
  HardDrive,
} from "lucide-react";

export function IngestionTracker({
  document,
  onClose,
}: {
  document: ClientDocument;
  onClose: () => void;
}) {
  const stages = [
    {
      id: "upload",
      name: "S3 Storage Ingestion",
      desc: "Uploaded to tenant-partitioned object bucket",
      icon: UploadCloud,
      status: "completed",
    },
    {
      id: "extract",
      name: "Document Text & Table Parsing",
      desc: "Extracted structural clean text and tables",
      icon: FileText,
      status: document.status === "uploaded" ? "processing" : "completed",
    },
    {
      id: "chunk",
      name: "Recursive Chunking & Token Overlap",
      desc: `Partitioned into 512-token segments with 50-token overlap (${document.chunkCount || 12} chunks)`,
      icon: Scissors,
      status: document.status === "ready" ? "completed" : document.status === "processing" ? "processing" : "pending",
    },
    {
      id: "embed",
      name: "Vector Embedding & Qdrant Indexing",
      desc: "Encoded with BGE-M3 dense vectors & indexed in isolated partition",
      icon: Cpu,
      status: document.status === "ready" ? "completed" : document.status === "processing" ? "processing" : "pending",
    },
    {
      id: "ready",
      name: "Knowledge Grounding Complete",
      desc: "Ready for hybrid cosine search and real-time citation synthesis",
      icon: CheckCircle2,
      status: document.status === "ready" ? "completed" : "pending",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in font-['Google_Sans',sans-serif]">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#090a0f] p-6 shadow-2xl space-y-6 animate-scale-in">
        <div className="flex items-center justify-between pb-3 border-b border-white/10 font-mono">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#ccff00]/10 border border-[#ccff00]/20 text-[#ccff00] flex items-center justify-center font-bold shadow-[0_0_10px_rgba(204,255,0,0.15)]">
              <Layers size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Ingestion Pipeline Telemetry</h3>
              <p className="text-xs text-zinc-400 truncate max-w-xs">{document.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-[#12141c] transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Pipeline Steps */}
        <div className="space-y-4 text-xs font-mono">
          {stages.map((st, i) => {
            const Icon = st.icon;
            const isCompleted = st.status === "completed";
            const isProcessing = st.status === "processing";
            return (
              <div key={st.id} className="flex items-start gap-3.5 relative">
                {i < stages.length - 1 && (
                  <div
                    className={cn(
                      "absolute left-4 top-8 w-0.5 h-10 -ml-px",
                      isCompleted ? "bg-[#ccff00]/60" : "bg-white/10"
                    )}
                  />
                )}
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all z-10",
                    isCompleted
                      ? "bg-[#ccff00] text-[#050608] shadow-[0_0_10px_rgba(204,255,0,0.3)] font-bold"
                      : isProcessing
                      ? "bg-[#ccff00]/20 text-[#ccff00] border border-[#ccff00]/40 animate-pulse"
                      : "bg-[#050608] text-zinc-600 border border-white/10"
                  )}
                >
                  {isProcessing ? (
                    <Loader2 size={14} className="animate-spin text-[#ccff00]" />
                  ) : (
                    <Icon size={14} />
                  )}
                </div>

                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="flex items-center justify-between">
                    <span className={cn("font-bold text-xs", isCompleted ? "text-white" : isProcessing ? "text-[#ccff00]" : "text-zinc-500")}>
                      {st.name}
                    </span>
                    <span className="text-[10px] font-mono capitalize text-zinc-400">
                      {st.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">{st.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400 font-mono">
          <span>Status: <strong className="text-[#ccff00] uppercase">{document.status}</strong></span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#050608] hover:bg-[#12141c] border border-white/10 text-white font-semibold cursor-pointer transition-colors"
          >
            Close Telemetry
          </button>
        </div>
      </div>
    </div>
  );
}
