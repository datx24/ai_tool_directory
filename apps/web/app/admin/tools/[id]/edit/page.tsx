"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AiTool, Category } from "@/lib/types";

export default function AdminEditToolPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [tool, setTool] = useState<AiTool | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toolId, setToolId] = useState("");

  useEffect(() => {
    params.then(p => {
      setToolId(p.id);
      Promise.all([
        fetch(`/api/admin/tools?search=`).then(r => r.json()),
        fetch("/api/admin/categories").then(r => r.json()),
      ]).then(([toolsData, catsData]) => {
        const found = (toolsData.tools || []).find((t: AiTool) => t.id === p.id);
        if (found) setTool(found);
        setCategories(catsData.categories || []);
      });
    });
  }, [params]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true); setError("");
    const fd = new FormData(e.currentTarget);
    const body: Record<string, unknown> = {
      name: fd.get("name"), short_description: fd.get("shortDescription"),
      full_description: fd.get("fullDescription"), logo_url: fd.get("logoUrl"),
      website_url: fd.get("websiteUrl"), affiliate_url: fd.get("affiliateUrl"),
      pricing_type: fd.get("pricingType"), category_id: fd.get("categoryId"),
      status: fd.get("status"),
      starting_price: parseFloat(String(fd.get("startingPrice"))) || 0,
      is_featured: fd.get("isFeatured") === "on",
      is_sponsored: fd.get("isSponsored") === "on",
    };
    try {
      const res = await fetch(`/api/admin/tools/${toolId}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error || "Failed"); return; }
      router.push("/admin/tools");
    } catch { setError("Network error"); }
    finally { setLoading(false); }
  }

  if (!tool) return <div className="text-zinc-500">Loading tool...</div>;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-white">Edit Tool: {tool.name}</h1>
      {error && <p className="mt-4 rounded-lg bg-red-400/10 border border-red-400/20 px-4 py-2 text-sm text-red-400">{error}</p>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Field label="Name" name="name" defaultValue={tool.name} required />
        <Field label="Short Description" name="shortDescription" type="textarea" defaultValue={tool.shortDescription || ""} />
        <Field label="Full Description" name="fullDescription" type="textarea" rows={6} defaultValue={tool.fullDescription || ""} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Logo URL" name="logoUrl" defaultValue={tool.logoUrl || ""} />
          <Field label="Website URL" name="websiteUrl" defaultValue={tool.websiteUrl || ""} />
        </div>
        <Field label="Affiliate URL" name="affiliateUrl" defaultValue={tool.affiliateUrl || ""} />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Category</label>
            <select name="categoryId" defaultValue={tool.categoryId} className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none">
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Pricing Type</label>
            <select name="pricingType" defaultValue={tool.pricingType} className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none">
              <option value="FREE">Free</option><option value="FREEMIUM">Freemium</option>
              <option value="PAID">Paid</option><option value="FREE_TRIAL">Free Trial</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Starting Price" name="startingPrice" type="number" defaultValue={String(tool.startingPrice || 0)} />
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Status</label>
            <select name="status" defaultValue={tool.status} className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none">
              <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option>
            </select>
          </div>
        </div>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-sm text-zinc-400">
            <input type="checkbox" name="isFeatured" defaultChecked={tool.isFeatured} className="rounded" /> Featured
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-400">
            <input type="checkbox" name="isSponsored" defaultChecked={tool.isSponsored} className="rounded" /> Sponsored
          </label>
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-hover disabled:opacity-50">
            {loading ? "Saving..." : "Save Changes"}
          </button>
          <button type="button" onClick={() => router.push("/admin/tools")} className="rounded-xl border border-border px-6 py-3 font-semibold text-zinc-400 hover:text-white transition-colors">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, name, type = "text", required, rows, defaultValue }: {
  label: string; name: string; type?: string; required?: boolean; rows?: number; defaultValue?: string;
}) {
  const cls = "w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white placeholder:text-zinc-600 outline-none focus:border-primary";
  return (
    <div>
      <label className="block text-sm font-medium text-zinc-400 mb-1">{label}</label>
      {type === "textarea" ? (
        <textarea name={name} rows={rows || 3} className={cls} required={required} defaultValue={defaultValue} />
      ) : (
        <input type={type} name={name} className={cls} required={required} defaultValue={defaultValue} />
      )}
    </div>
  );
}
