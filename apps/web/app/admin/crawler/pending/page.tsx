"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { PendingTool } from "@/lib/crawler-types";
import type { Category } from "@/lib/types";

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "pending_review", label: "Pending Review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "needs_edit", label: "Needs Edit" },
];

export default function PendingToolsPage() {
  const [tools, setTools] = useState<PendingTool[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("pending_review");
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    fetch("/api/admin/categories").then(r => r.json()).then(d => setCategories(d.categories || []));
  }, []);

  useEffect(() => { loadTools(); }, [statusFilter]);

  async function loadTools() {
    const qs = statusFilter ? `?status=${statusFilter}` : "";
    const res = await fetch(`/api/admin/pending-tools${qs}`);
    const data = await res.json();
    setTools(data.pendingTools || []);
    setTotal(data.total || 0);
  }

  async function handleApprove(id: string, categoryId: string) {
    if (!categoryId) { alert("Select a category first"); return; }
    const res = await fetch(`/api/admin/pending-tools/${id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categoryId, reviewerNotes: "Approved via admin UI" }),
    });
    if (res.ok) loadTools();
    else { const d = await res.json(); alert(d.error || "Failed"); }
  }

  async function handleReject(id: string) {
    const reason = prompt("Rejection reason (optional):");
    await fetch(`/api/admin/pending-tools/${id}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: reason || "" }),
    });
    loadTools();
  }

  function statusBadge(status: string) {
    const colors: Record<string, string> = {
      pending_review: "bg-amber-400/10 text-amber-400 border-amber-400/20",
      approved: "bg-emerald-400/10 text-emerald-400 border-emerald-400/20",
      rejected: "bg-red-400/10 text-red-400 border-red-400/20",
      needs_edit: "bg-sky-400/10 text-sky-400 border-sky-400/20",
    };
    return `rounded-full border px-2 py-0.5 text-xs font-medium ${colors[status] || "bg-zinc-400/10 text-zinc-400"}`;
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Pending Tools</h1>
          <p className="text-sm text-zinc-500">{total} total</p>
        </div>
        <Link href="/admin/crawler" className="text-sm text-primary hover:text-primary-hover">← Back to Crawler</Link>
      </div>

      {/* Status Filter */}
      <div className="mt-6 flex flex-wrap gap-2">
        {STATUS_FILTERS.map(sf => (
          <button key={sf.value} onClick={() => setStatusFilter(sf.value)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === sf.value ? "border-primary bg-primary/10 text-primary" : "border-border text-zinc-500 hover:border-primary/40"
            }`}>{sf.label}</button>
        ))}
      </div>

      {/* Tools List */}
      <div className="mt-6 space-y-4">
        {tools.map((pt) => (
          <div key={pt.id} className="glass p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3">
                  {pt.detectedLogoUrl && (
                    <img src={pt.detectedLogoUrl} alt="" className="h-10 w-10 rounded-lg object-contain bg-surface-3" />
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-white">{pt.detectedName}</h3>
                      <span className={statusBadge(pt.status)}>{pt.status.replace("_", " ")}</span>
                      {pt.duplicateCandidateToolId && (
                        <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-xs text-amber-400 border border-amber-400/20">
                          ⚠️ Duplicate?
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-zinc-500 mt-0.5 truncate max-w-md">
                      {pt.detectedTagline || pt.detectedDescription?.slice(0, 100)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                  <a href={pt.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:text-primary truncate max-w-[200px]">
                    🔗 {pt.sourceUrl}
                  </a>
                  {pt.detectedPricingType && <span className="rounded-full bg-surface-3 px-2 py-0.5">{pt.detectedPricingType}</span>}
                  <span>Score: {pt.confidenceScore}%</span>
                  {pt.duplicateCandidate && (
                    <span className="text-amber-400">→ Existing: {pt.duplicateCandidate.name}</span>
                  )}
                </div>
              </div>

              {pt.status === "pending_review" && (
                <div className="flex items-center gap-2 shrink-0">
                  <select id={`cat-${pt.id}`} className="rounded-lg border border-border bg-surface-3 px-3 py-2 text-sm text-white outline-none">
                    <option value="">Category...</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <button onClick={() => {
                    const sel = document.getElementById(`cat-${pt.id}`) as HTMLSelectElement;
                    handleApprove(pt.id, sel.value);
                  }} className="rounded-lg bg-emerald-500/10 px-4 py-2 text-sm text-emerald-400 hover:bg-emerald-500/20 transition-colors font-medium">
                    ✓ Approve
                  </button>
                  <button onClick={() => handleReject(pt.id)}
                    className="rounded-lg bg-red-500/10 px-4 py-2 text-sm text-red-400 hover:bg-red-500/20 transition-colors font-medium">
                    ✗ Reject
                  </button>
                  <Link href={`/admin/crawler/pending/${pt.id}`}
                    className="rounded-lg bg-surface-3 px-4 py-2 text-sm text-zinc-400 hover:text-white transition-colors font-medium">
                    ✎ Edit
                  </Link>
                </div>
              )}
            </div>
          </div>
        ))}
        {tools.length === 0 && <p className="py-10 text-center text-zinc-500">No pending tools matching filter.</p>}
      </div>
    </div>
  );
}
