"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { DataSource } from "@/lib/crawler-types";

const SOURCE_TYPE_OPTIONS = [
  { value: "official_site", label: "Official Site" },
  { value: "rss", label: "RSS Feed" },
  { value: "github", label: "GitHub" },
  { value: "product_hunt", label: "Product Hunt" },
];

const API = "/api/admin";

export default function DataSourcesPage() {
  const [sources, setSources] = useState<DataSource[]>([]);
  const [total, setTotal] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  // Add form state
  const [toolId, setToolId] = useState("");
  const [sourceType, setSourceType] = useState("rss");
  const [sourceUrl, setSourceUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => { loadSources(); }, []);

  async function loadSources() {
    try {
      const res = await fetch(`${API}/data-sources`);
      const data = await res.json();
      setSources(data.dataSources || []);
      setTotal(data.total || 0);
    } catch { /* empty */ }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true); setMessage(null);
    try {
      const res = await fetch(`${API}/data-sources`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toolId, sourceType, sourceUrl, notes }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ text: "✅ Data source added!", ok: true });
        setToolId(""); setSourceUrl(""); setNotes("");
        setShowAdd(false);
        loadSources();
      } else {
        setMessage({ text: `Error: ${data.error}`, ok: false });
      }
    } catch {
      setMessage({ text: "Network error", ok: false });
    }
    setAdding(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this data source?")) return;
    try {
      await fetch(`${API}/data-sources/${id}`, { method: "DELETE" });
      loadSources();
    } catch { /* empty */ }
  }

  function statusBadge(status: string) {
    const colors: Record<string, string> = {
      active: "bg-emerald-400/10 text-emerald-400 border-emerald-400/20",
      inactive: "bg-zinc-400/10 text-zinc-400 border-zinc-400/20",
      error: "bg-red-400/10 text-red-400 border-red-400/20",
    };
    return `rounded-full border px-2 py-0.5 text-xs font-medium ${colors[status] || "bg-zinc-400/10 text-zinc-400"}`;
  }

  function typeBadge(type: string) {
    const colors: Record<string, string> = {
      rss: "bg-amber-400/10 text-amber-400",
      github: "bg-[#238636]/10 text-[#238636]",
      product_hunt: "bg-[#da552f]/10 text-[#da552f]",
      official_site: "bg-sky-400/10 text-sky-400",
    };
    return `rounded-full px-2 py-0.5 text-xs font-medium ${colors[type] || "bg-zinc-400/10 text-zinc-400"}`;
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Data Sources</h1>
          <p className="text-sm text-zinc-500">{total} linked sources</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowAdd(!showAdd)}
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover transition-colors">
            + Add Source
          </button>
          <Link href="/admin/crawler" className="text-sm text-primary hover:text-primary-hover self-center">← Crawler</Link>
        </div>
      </div>

      {message && (
        <p className={`mt-4 rounded-lg px-4 py-2 text-sm border ${message.ok
          ? "bg-emerald-400/10 text-emerald-400 border-emerald-400/20"
          : "bg-red-400/10 text-red-400 border-red-400/20"}`}>
          {message.text}
        </p>
      )}

      {/* Add Form */}
      {showAdd && (
        <form onSubmit={handleAdd} className="mt-6 glass p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white">Link New Data Source</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-500 mb-1">Tool ID</label>
              <input value={toolId} onChange={e => setToolId(e.target.value)} required placeholder="Tool ID"
                className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none focus:border-primary placeholder:text-zinc-600" />
            </div>
            <div>
              <label className="block text-xs text-zinc-500 mb-1">Source Type</label>
              <select value={sourceType} onChange={e => setSourceType(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none">
                {SOURCE_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-zinc-500 mb-1">Source URL</label>
            <input type="url" value={sourceUrl} onChange={e => setSourceUrl(e.target.value)} required placeholder="https://..."
              className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none focus:border-primary placeholder:text-zinc-600" />
          </div>
          <div>
            <label className="block text-xs text-zinc-500 mb-1">Notes (optional)</label>
            <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Changelog RSS feed"
              className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none placeholder:text-zinc-600" />
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={adding}
              className="rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-hover disabled:opacity-50 transition-colors">
              {adding ? "Adding..." : "Add Source"}
            </button>
            <button type="button" onClick={() => setShowAdd(false)}
              className="rounded-xl bg-surface-3 px-6 py-3 font-semibold text-zinc-400 hover:text-white transition-colors">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Sources List */}
      <div className="mt-6 glass overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-left text-xs font-semibold uppercase text-zinc-500">
              <th className="px-4 py-3">Tool</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">URL</th>
              <th className="px-4 py-3 hidden sm:table-cell">Status</th>
              <th className="px-4 py-3 hidden md:table-cell">Last Checked</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((ds) => (
              <tr key={ds.id} className="border-b border-border/50 hover:bg-surface-3/30 transition-colors">
                <td className="px-4 py-3 text-sm text-white">
                  {ds.tool?.name || ds.toolId}
                </td>
                <td className="px-4 py-3">
                  <span className={typeBadge(ds.sourceType)}>{ds.sourceType}</span>
                </td>
                <td className="px-4 py-3 text-sm max-w-[250px] truncate">
                  <a href={ds.sourceUrl} target="_blank" rel="noopener noreferrer"
                    className="text-zinc-400 hover:text-primary transition-colors">
                    {ds.sourceUrl}
                  </a>
                </td>
                <td className="px-4 py-3 hidden sm:table-cell">
                  <span className={statusBadge(ds.status)}>{ds.status}</span>
                </td>
                <td className="px-4 py-3 text-sm text-zinc-500 hidden md:table-cell">
                  {ds.lastCheckedAt ? new Date(ds.lastCheckedAt).toLocaleString() : "Never"}
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => handleDelete(ds.id)}
                    className="text-xs text-red-400 hover:text-red-300 transition-colors">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {sources.length === 0 && (
          <p className="p-8 text-center text-zinc-500">
            No data sources yet. Link a tool to its official website, GitHub, or RSS feed.
          </p>
        )}
      </div>
    </div>
  );
}
