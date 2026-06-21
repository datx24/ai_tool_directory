"use client";

import { useState } from "react";
import Link from "next/link";

export default function ImportPage() {
  const [mode, setMode] = useState<"csv" | "json">("csv");
  const [jsonText, setJsonText] = useState("");
  const [result, setResult] = useState<{ created: number; skipped: number; total: number } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCSV(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true); setError(""); setResult(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/admin/import/csv", { method: "POST", body: fd });
    const d = await res.json();
    if (res.ok) setResult(d); else setError(d.error);
    setLoading(false);
  }

  async function handleJSON() {
    setLoading(true); setError(""); setResult(null);
    try {
      const parsed = JSON.parse(jsonText);
      const tools = Array.isArray(parsed) ? parsed : parsed.tools;
      const res = await fetch("/api/admin/import/json", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tools }),
      });
      const d = await res.json();
      if (res.ok) setResult(d); else setError(d.error);
    } catch { setError("Invalid JSON"); }
    setLoading(false);
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Import Tools</h1>
        <Link href="/admin/crawler" className="text-sm text-primary">← Back</Link>
      </div>

      <div className="mt-6 flex gap-2">
        <button onClick={() => setMode("csv")} className={`rounded-lg px-4 py-2 text-sm font-medium ${mode === "csv" ? "bg-primary text-white" : "bg-surface-3 text-zinc-400"}`}>CSV Upload</button>
        <button onClick={() => setMode("json")} className={`rounded-lg px-4 py-2 text-sm font-medium ${mode === "json" ? "bg-primary text-white" : "bg-surface-3 text-zinc-400"}`}>JSON Paste</button>
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-400/10 border border-red-400/20 px-4 py-2 text-sm text-red-400">{error}</p>}
      {result && (
        <div className="mt-4 rounded-lg bg-emerald-400/10 border border-emerald-400/20 px-4 py-3 text-sm text-emerald-400">
          ✅ Imported: {result.created} created, {result.skipped} skipped out of {result.total} total.
          <Link href="/admin/crawler/pending" className="ml-2 underline">Review now →</Link>
        </div>
      )}

      {mode === "csv" ? (
        <form onSubmit={handleCSV} className="mt-6 glass p-6 space-y-4">
          <p className="text-sm text-zinc-500">Upload CSV with columns: name, website_url, description, pricing_type, logo_url, categories, tags</p>
          <input type="file" name="file" accept=".csv" required className="text-zinc-400 text-sm" />
          <button type="submit" disabled={loading} className="rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-hover disabled:opacity-50">
            {loading ? "Importing..." : "📤 Import CSV"}
          </button>
        </form>
      ) : (
        <div className="mt-6 glass p-6 space-y-4">
          <p className="text-sm text-zinc-500">Paste JSON array: [{"{"} &quot;name&quot;, &quot;websiteUrl&quot;, &quot;description&quot;, ... {"}"}]</p>
          <textarea value={jsonText} onChange={e => setJsonText(e.target.value)} rows={10} placeholder='[{"name": "Tool", "websiteUrl": "https://..."}]'
            className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white font-mono text-sm outline-none resize-none" />
          <button onClick={handleJSON} disabled={loading} className="rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-hover disabled:opacity-50">
            {loading ? "Importing..." : "📤 Import JSON"}
          </button>
        </div>
      )}
    </div>
  );
}
