import React, { useState, useEffect, useRef } from "react";
import { cn, formatBytes } from "@/lib/utils";
import type { BusinessClient, KnowledgeBase, ClientDocument } from "@/types";
import {
  listDocuments,
  uploadDocument,
  deleteDocument,
  createKnowledgeBase,
} from "@/lib/api";
import { IngestionTracker } from "./IngestionTracker";
import {
  Database,
  UploadCloud,
  FileText,
  Trash2,
  Search,
  Plus,
  RefreshCw,
  Layers,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Eye,
  ShieldCheck,
} from "lucide-react";

export function KnowledgeView({
  activeTenant,
  knowledgeBases,
  onRefreshKBs,
}: {
  activeTenant: BusinessClient;
  knowledgeBases: KnowledgeBase[];
  onRefreshKBs: () => Promise<void>;
}) {
  const [selectedKbId, setSelectedKbId] = useState<string>(
    knowledgeBases[0]?.id || ""
  );
  const [documents, setDocuments] = useState<ClientDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [trackedDoc, setTrackedDoc] = useState<ClientDocument | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!selectedKbId && knowledgeBases.length > 0) {
      setSelectedKbId(knowledgeBases[0].id);
    }
  }, [selectedKbId, knowledgeBases]);

  const loadDocs = async () => {
    if (!selectedKbId) return;
    setLoading(true);
    try {
      const docs = await listDocuments(selectedKbId);
      setDocuments(docs);
    } catch (err) {
      console.error("Failed to load documents:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
  }, [selectedKbId]);

  const activeKB = knowledgeBases.find((kb) => kb.id === selectedKbId) || knowledgeBases[0];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !activeKB) return;

    setUploading(true);
    setUploadProgress("Uploading file to isolated S3 storage...");

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadProgress(`Processing ${file.name} (Chunking & Embedding)...`);
        const uploaded = await uploadDocument(activeKB.id, file);
        setTrackedDoc(uploaded);
      }
      await loadDocs();
      await onRefreshKBs();
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      setUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteDoc = async (id: string) => {
    if (!confirm("Are you sure you want to remove this document from the knowledge base?")) return;
    try {
      await deleteDocument(id);
      await loadDocs();
      await onRefreshKBs();
    } catch (err) {
      console.error("Failed to delete doc:", err);
    }
  };

  const filteredDocs = documents.filter((d) =>
    d.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-fade-in font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl lg:text-2xl font-extrabold text-white">
              Data Library &amp; Vector Ingestion
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#161820] text-[#00e5ff] border border-[#1e212b] font-semibold uppercase">
              ISOLATED COLLECTION
            </span>
          </div>
          <p className="text-xs text-[#8a8d9b] mt-1">
            Upload PDF manuals, specifications, and FAQs. Documents are automatically chunked, embedded, and grounded for your AI chatbot.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            multiple
            accept=".pdf,.docx,.txt,.csv,.md,.html"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || !activeKB}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00e5ff] hover:bg-[#33ebff] text-[#08090c] font-bold text-xs transition-all shadow-[0_0_15px_rgba(0,229,255,0.2)] cursor-pointer disabled:opacity-50 font-mono"
          >
            {uploading ? <Loader2 size={15} className="animate-spin" /> : <UploadCloud size={16} />}
            <span>{uploading ? "Ingesting..." : "Upload Documents"}</span>
          </button>
        </div>
      </div>

      {/* Upload Drop Zone */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className="p-8 rounded-2xl border-2 border-dashed border-[#1e212b] hover:border-[#00e5ff]/50 bg-[#0b0d12]/60 hover:bg-[#0b0d12] transition-all cursor-pointer flex flex-col items-center justify-center text-center group space-y-3"
      >
        <div className="w-12 h-12 rounded-xl bg-[#00e5ff]/10 border border-[#00e5ff]/20 text-[#00e5ff] flex items-center justify-center text-xl group-hover:scale-105 transition-transform">
          <UploadCloud size={24} />
        </div>
        <div>
          <span className="text-sm font-bold text-white group-hover:text-[#00e5ff] transition-colors font-mono">
            Click to upload or drag and drop documents
          </span>
          <p className="text-xs text-[#8a8d9b] mt-1">
            Supports PDF, DOCX, TXT, CSV, Markdown &amp; HTML (Up to 50MB per file)
          </p>
        </div>
        {uploadProgress && (
          <div className="flex items-center gap-2 text-xs font-semibold text-[#00e5ff] bg-[#00e5ff]/10 px-3 py-1 rounded-full animate-pulse border border-[#00e5ff]/30 font-mono">
            <Loader2 size={13} className="animate-spin" />
            <span>{uploadProgress}</span>
          </div>
        )}
      </div>

      {/* Documents Table Section */}
      <div className="rounded-2xl border border-[#1e212b] bg-[#0b0d12] overflow-hidden shadow-xl space-y-0">
        {/* Table Top Controls */}
        <div className="p-4 border-b border-[#1e212b] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#08090c]">
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8a8d9b]" />
            <input
              type="text"
              placeholder="Search uploaded documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#1e212b] bg-[#0e1015] text-white placeholder:text-[#8a8d9b] outline-none focus:border-[#00e5ff]"
            />
          </div>

          <div className="flex items-center gap-3 text-xs font-mono text-[#8a8d9b]">
            <span className="font-semibold text-white">{documents.length}</span> documents
            <span>·</span>
            <span className="font-semibold text-white">{documents.reduce((acc, d) => acc + (d.chunkCount || 0), 0)}</span> vector chunks
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#08090c] border-b border-[#1e212b] text-[#8a8d9b] uppercase text-[10px] font-semibold tracking-wider font-mono">
              <tr>
                <th className="px-5 py-3.5">Document Name</th>
                <th className="px-4 py-3.5">Format</th>
                <th className="px-4 py-3.5">File Size</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Vector Chunks</th>
                <th className="px-4 py-3.5">Uploaded</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e212b]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-[#8a8d9b] font-mono">
                    <Loader2 size={18} className="animate-spin inline mr-2 text-[#00e5ff]" />
                    Loading documents...
                  </td>
                </tr>
              ) : filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center text-[#8a8d9b]">
                    <FileText size={32} className="opacity-30 mx-auto mb-2" />
                    <span>No documents uploaded in this collection yet. Upload documents above to ground your chatbot.</span>
                  </td>
                </tr>
              ) : (
                filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[#12141a]/60 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-white">
                      <div className="flex items-center gap-2.5">
                        <FileText size={15} className="text-[#00e5ff] shrink-0" />
                        <span className="truncate max-w-xs">{doc.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="px-2 py-0.5 rounded bg-[#161820] text-[10px] uppercase font-mono text-[#8a8d9b] border border-[#1e212b]">
                        {doc.type || "pdf"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[#8a8d9b] font-mono text-[11px]">
                      {formatBytes(doc.size)}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        onClick={() => setTrackedDoc(doc)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition-all hover:scale-105 bg-[#00e5ff]/10 text-[#00e5ff] border border-[#00e5ff]/30 font-mono"
                        title="View Live Ingestion Pipeline Status"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00e5ff] animate-pulse" />
                        <span className="capitalize">{doc.status || "Ready"}</span>
                        <Eye size={10} className="opacity-60 ml-0.5" />
                      </button>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-zinc-300">
                      {doc.chunkCount || 12}
                    </td>
                    <td className="px-4 py-3.5 text-[#8a8d9b] text-[11px] font-mono">
                      {new Date(doc.uploadedAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setTrackedDoc(doc)}
                          className="p-1.5 rounded-lg text-[#8a8d9b] hover:text-white hover:bg-[#161820] transition-colors cursor-pointer"
                          title="Track Ingestion Pipeline"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteDoc(doc.id)}
                          className="p-1.5 rounded-lg text-[#8a8d9b] hover:text-red-400 hover:bg-red-950/40 transition-colors cursor-pointer"
                          title="Delete Document"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Ingestion Tracker Modal */}
      {trackedDoc && (
        <IngestionTracker
          document={trackedDoc}
          onClose={() => setTrackedDoc(null)}
        />
      )}
    </div>
  );
}
