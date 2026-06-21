"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { PendingTool } from "@/lib/crawler-types";
import type { Category } from "@/lib/types";

export default function EditPendingToolPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [pt, setPt] = useState<PendingTool | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toolId, setToolId] = useState("");

  useEffect(() => {
    params.then(p => {
      setToolId(p.id);
      fetch(`/api/admin/pending-tools/${p.id}`).then(r => r.json()).then(d => setPt(d.pendingTool));
      fetch("/api/admin/categories").then(r => r.json()).then(d => setCategories(d.categories || []));
    });
  }, [params]);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setSaving(true); setError("");
    const fd = new FormData(e.currentTarget);
    const body = { detected_name: fd.get("name"), detected_description: fd.get("description"), detected_website_url: fd.get("websiteUrl"), detected_pricing_type: fd.get("pricingType") };
    const res = await fetch(`/api/admin/pending-tools/${toolId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) router.push("/admin/crawler/pending");
    else { const d = await res.json(); setError(d.error); }
    setSaving(false);
  }

  async function handleApprove() {
    const sel = document.getElementById("cat") as HTMLSelectElement;
    if (!sel.value) { alert("Select category"); return; }
    const res = await fetch(`/api/admin/pending-tools/${toolId}/approve`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ categoryId: sel.value }) });
    if (res.ok) router.push("/admin/crawler/pending"); else { const d = await res.json(); setError(d.error); }
  }

  if (!pt) return <div className="text-zinc-500">Loading...</div>;

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Review: {pt.detectedName}</h1>
        <Link href="/admin/crawler/pending" className="text-sm text-primary">← Back</Link>
      </div>
      <div className="mt-4 glass p-4 text-sm text-zinc-500">
        Source: <a href={pt.sourceUrl} target="_blank" className="text-primary">{pt.sourceUrl}</a> | Score: {pt.confidenceScore}%
        {pt.duplicateCandidate && <span className="ml-2 text-amber-400">⚠️ Dup: {pt.duplicateCandidate.name}</span>}
      </div>
      {error && <p className="mt-4 rounded-lg bg-red-400/10 border border-red-400/20 px-4 py-2 text-sm text-red-400">{error}</p>}
      <form onSubmit={handleSave} className="mt-6 space-y-4">
        <div><label className="block text-sm text-zinc-400 mb-1">Name</label><input name="name" defaultValue={pt.detectedName} required className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none focus:border-primary" /></div>
        <div><label className="block text-sm text-zinc-400 mb-1">Description</label><textarea name="description" defaultValue={pt.detectedDescription || ""} rows={5} className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none focus:border-primary resize-none" /></div>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="block text-sm text-zinc-400 mb-1">Website</label><input name="websiteUrl" defaultValue={pt.detectedWebsiteUrl || ""} className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none" /></div>
          <div><label className="block text-sm text-zinc-400 mb-1">Pricing</label><select name="pricingType" defaultValue={pt.detectedPricingType || "FREE"} className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none"><option value="FREE">Free</option><option value="FREEMIUM">Freemium</option><option value="PAID">Paid</option><option value="FREE_TRIAL">Free Trial</option></select></div>
        </div>
        <button type="submit" disabled={saving} className="rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-hover disabled:opacity-50">{saving ? "Saving..." : "Save"}</button>
      </form>
      {pt.status === "pending_review" && (
        <div className="mt-8 glass p-5">
          <h3 className="text-sm font-semibold text-white mb-3">Approve & Publish</h3>
          <div className="flex gap-3">
            <select id="cat" className="flex-1 rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none"><option value="">Category...</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <button onClick={handleApprove} className="rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-white hover:bg-emerald-600">✓ Approve</button>
          </div>
        </div>
      )}
    </div>
  );
}
