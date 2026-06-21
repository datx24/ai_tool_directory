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

export default function AdminCrawlerPage() {
  const [jobs, setJobs] = useState<CrawlJob[]>([]);
  const [sourceType, setSourceType] = useState("official_site");
  const [sourceUrl, setSourceUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => { loadJobs(); }, []);

  async function loadJobs() {
    const res = await fetch("/api/admin/crawl-jobs");
    const data = await res.json();
    setJobs(data.jobs || []);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true); setMessage("");
    try {
      const res = await fetch("/api/admin/crawl-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceType, sourceUrl: sourceUrl }),
      });
      const data = await res.json();
      if (!res.ok) { setMessage(`Error: ${data.error}`); return; }
      setMessage("✅ Crawl job created and started!");
      setSourceUrl("");
      setTimeout(loadJobs, 1000);
    } catch { setMessage("Network error"); }
    finally { setSubmitting(false); }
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
      <p className="mt-1 text-sm text-zinc-500">Crawl websites to discover new AI tools</p>

      {/* Create Crawl Job */}
      <div className="mt-6 glass p-6">
        <h2 className="text-lg font-semibold text-white mb-4">🕷️ New Crawl Job</h2>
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
      <div className="mt-6 flex gap-3">
        <Link href="/admin/crawler/pending" className="glass glass-hover px-5 py-3 text-sm font-medium text-white flex items-center gap-2">
          📋 Pending Tools
        </Link>
        <Link href="/admin/crawler/import" className="glass glass-hover px-5 py-3 text-sm font-medium text-white flex items-center gap-2">
          📥 Import CSV/JSON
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
                  <td className="px-4 py-3 text-sm text-zinc-500">{job.sourceType}</td>
                  <td className="px-4 py-3"><span className={statusBadge(job.status)}>{job.status}</span></td>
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
