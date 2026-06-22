"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { CrawlJob } from "@/lib/crawler-types";

const SOURCE_TYPES = [
  { value: "official_site", label: "Official Website" },
  { value: "product_hunt", label: "Product Hunt" },
  { value: "github", label: "GitHub Repo" },
  { value: "rss", label: "RSS Feed" },
];

const API = "/api/admin";

export default function AdminCrawlerPage() {
  const [jobs, setJobs] = useState<CrawlJob[]>([]);
  const [sourceType, setSourceType] = useState("official_site");
  const [sourceUrl, setSourceUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [importStatus, setImportStatus] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => { loadJobs(); }, []);

  async function loadJobs() {
    try {
      const res = await fetch(`${API}/crawl-jobs`);
      const data = await res.json();
      setJobs(data.jobs || []);
    } catch { /* empty */ }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true); setMessage("");
    try {
      const res = await fetch(`${API}/crawl-jobs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceType, sourceUrl }),
      });
      const data = await res.json();
      if (!res.ok) { setMessage(`Error: ${data.error}`); return; }
      setMessage("✅ Crawl job created and started!");
      setSourceUrl("");
      setTimeout(loadJobs, 1500);
    } catch { setMessage("Network error"); }
    finally { setSubmitting(false); }
  }

  async function runImporter(type: "producthunt" | "github" | "rss") {
    setImportStatus({ text: `Starting ${type} import...`, ok: true });
    try {
      let endpoint = "";
      let body = {};
      if (type === "producthunt") {
        endpoint = "/import/producthunt";
        body = { topics: ["artificial-intelligence", "ai", "productivity", "developer-tools", "design-tools", "chatbot"] };
      } else if (type === "github") {
        endpoint = "/import/github";
        body = { topics: ["artificial-intelligence", "llm", "ai-agent", "rag", "stable-diffusion", "text-to-speech", "speech-to-text", "computer-vision", "ai-tool", "chatbot"], minStars: 100 };
      } else if (type === "rss") {
        endpoint = "/rss/fetch-all";
      }

      const res = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) {
        setImportStatus({ text: `✅ ${data.message || "Import started!"}${data.job ? ` Job: ${data.job.id}` : ""}`, ok: true });
        setTimeout(loadJobs, 2000);
      } else {
        setImportStatus({ text: `Error: ${data.error}`, ok: false });
      }
    } catch (e) {
      setImportStatus({ text: `Network error: ${e}`, ok: false });
    }
  }

  function statusBadge(status: string) {
    const colors: Record<string, string> = {
      queued: "bg-zinc-400/10 text-zinc-400",
      running: "bg-sky-400/10 text-sky-400",
      succeeded: "bg-emerald-400/10 text-emerald-400",
      failed: "bg-red-400/10 text-red-400",
    };
    return `rounded-full px-2 py-0.5 text-xs font-medium ${colors[status] || "bg-zinc-400/10 text-zinc-400"}`;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Crawler Pipeline</h1>
      <p className="mt-1 text-sm text-zinc-500">Crawl websites and import AI tools from multiple sources</p>

      {/* Import buttons */}
      <div className="mt-6 glass p-6">
        <h2 className="text-lg font-semibold text-white mb-4">🚀 Quick Import</h2>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => runImporter("producthunt")}
            className="rounded-xl bg-[#da552f]/10 border border-[#da552f]/20 px-5 py-3 text-sm font-semibold text-[#da552f] hover:bg-[#da552f]/20 transition-colors flex items-center gap-2">
            <span className="text-lg">🏆</span> Product Hunt Import
          </button>
          <button onClick={() => runImporter("github")}
            className="rounded-xl bg-[#238636]/10 border border-[#238636]/20 px-5 py-3 text-sm font-semibold text-[#238636] hover:bg-[#238636]/20 transition-colors flex items-center gap-2">
            <span className="text-lg">🐙</span> GitHub Topics Import
          </button>
          <button onClick={() => runImporter("rss")}
            className="rounded-xl bg-amber-400/10 border border-amber-400/20 px-5 py-3 text-sm font-semibold text-amber-400 hover:bg-amber-400/20 transition-colors flex items-center gap-2">
            <span className="text-lg">📡</span> Fetch All RSS Feeds
          </button>
        </div>
        {importStatus && (
          <p className={`mt-4 rounded-lg px-4 py-2 text-sm border ${importStatus.ok
            ? "bg-emerald-400/10 text-emerald-400 border-emerald-400/20"
            : "bg-red-400/10 text-red-400 border-red-400/20"}`}>
            {importStatus.text}
          </p>
        )}
      </div>

      {/* Create Crawl Job */}
      <div className="mt-6 glass p-6">
        <h2 className="text-lg font-semibold text-white mb-4">🕷️ Crawl Single URL</h2>
        {message && (
          <p className={`mb-4 rounded-lg px-4 py-2 text-sm ${message.startsWith("✅") ? "bg-emerald-400/10 text-emerald-400 border border-emerald-400/20" : "bg-red-400/10 text-red-400 border border-red-400/20"}`}>
            {message}
          </p>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-shrink-0">
            <label className="block text-sm font-medium text-zinc-400 mb-1">Source Type</label>
            <select value={sourceType} onChange={(e) => setSourceType(e.target.value)}
              className="rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none w-full sm:w-48">
              {SOURCE_TYPES.map(st => <option key={st.value} value={st.value}>{st.label}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-400 mb-1">URL</label>
            <input type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} required
              placeholder="https://example.com"
              className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white placeholder:text-zinc-600 outline-none focus:border-primary" />
          </div>
          <button type="submit" disabled={submitting}
            className="rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-hover disabled:opacity-50 transition-colors whitespace-nowrap">
            {submitting ? "Starting..." : "🚀 Start Crawl"}
          </button>
        </form>
      </div>

      {/* Quick Actions */}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/admin/crawler/pending" className="glass glass-hover px-5 py-3 text-sm font-medium text-white flex items-center gap-2">
          📋 Pending Tools
        </Link>
        <Link href="/admin/crawler/import" className="glass glass-hover px-5 py-3 text-sm font-medium text-white flex items-center gap-2">
          📥 Import CSV/JSON
        </Link>
        <Link href="/admin/crawler/data-sources" className="glass glass-hover px-5 py-3 text-sm font-medium text-white flex items-center gap-2">
          🔗 Data Sources
        </Link>
      </div>

      {/* Jobs List */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Recent Crawl Jobs</h2>
          <button onClick={loadJobs} className="text-sm text-primary hover:text-primary-hover transition-colors">
            ↻ Refresh
          </button>
        </div>
        <div className="glass overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border text-left text-xs font-semibold uppercase text-zinc-500">
                <th className="px-4 py-3">URL</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 hidden sm:table-cell">Results</th>
                <th className="px-4 py-3 hidden sm:table-cell">Created</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.id} className="border-b border-border/50 hover:bg-surface-3/30 transition-colors">
                  <td className="px-4 py-3 text-sm text-white max-w-[250px] truncate">
                    <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
                      {job.sourceUrl}
                    </a>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-surface-3 px-2 py-0.5 text-xs text-zinc-400">{job.sourceType}</span>
                  </td>
                  <td className="px-4 py-3"><span className={statusBadge(job.status)}>{job.status}</span></td>
                  <td className="px-4 py-3 text-sm text-zinc-500 hidden sm:table-cell">{job.resultCount || "—"}</td>
                  <td className="px-4 py-3 text-sm text-zinc-500 hidden sm:table-cell">
                    {new Date(job.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/crawler/${job.id}`} className="text-xs text-primary hover:underline">View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {jobs.length === 0 && <p className="p-8 text-center text-zinc-500">No crawl jobs yet. Start one above!</p>}
        </div>
      </div>
    </div>
  );
}
