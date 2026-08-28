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
      name: "File Upload & S3 Ingestion",
      desc: "Stored in isolated tenant partition bucket",
      icon: UploadCloud,
      status: "completed",
    },
    {
      id: "extract",
      name: "Document Text & Table Parsing",
      desc: "Parsed PDF/DOCX layouts and clean text",
      icon: FileText,
      status: document.status === "uploaded" ? "processing" : "completed",
    },
    {
      id: "chunk",
      name: "Recursive Chunking & Tokenization",
      desc: `Split into 512-token chunks with 50-token overlap (${document.chunkCount || 12} chunks created)`,
      icon: Scissors,
      status: document.status === "ready" ? "completed" : document.status === "processing" ? "processing" : "pending",
    },
    {
      id: "embed",
      name: "Vector Embeddings & Qdrant Indexing",
      desc: "Embedded with BGE-M3 model & stored in Qdrant dense vector space",
      icon: Cpu,
      status: document.status === "ready" ? "completed" : document.status === "processing" ? "processing" : "pending",
    },
    {
      id: "ready",
      name: "Knowledge Base Grounded",
      desc: "Your AI chatbot can now retrieve and quote this document in real-time answers",
      icon: CheckCircle2,
      status: document.status === "ready" ? "completed" : "pending",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-fade-in">
      <div className="w-full max-w-lg rounded-3xl border border-emerald-500/30 bg-slate-900 p-6 shadow-2xl space-y-6 animate-scale-in">
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
              <Layers size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Knowledge Ingestion Tracker</h3>
              <p className="text-xs text-slate-400 truncate max-w-xs">{document.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Pipeline Steps */}
        <div className="space-y-4 text-xs">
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
                      isCompleted ? "bg-emerald-500/60" : "bg-slate-800"
                    )}
                  />
                )}
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all z-10",
                    isCompleted
                      ? "bg-emerald-500 text-slate-950 shadow-xs shadow-emerald-500/30"
                      : isProcessing
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 animate-pulse"
                      : "bg-slate-800 text-slate-500 border border-slate-700"
                  )}
                >
                  {isProcessing ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Icon size={15} />
                  )}
                </div>

                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="flex items-center justify-between">
                    <span className={cn("font-bold text-xs", isCompleted ? "text-white" : isProcessing ? "text-emerald-400" : "text-slate-400")}>
                      {st.name}
                    </span>
                    <span className="text-[10px] font-mono capitalize text-slate-400">
                      {st.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{st.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-border/80 flex items-center justify-between text-xs text-slate-400">
          <span>Status: <strong className="text-emerald-400 uppercase font-mono">{document.status}</strong></span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer transition-colors"
          >
            Close Tracker
          </button>
        </div>
      </div>
    </div>
  );
}
