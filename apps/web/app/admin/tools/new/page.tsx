"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Category } from "@/lib/types";

export default function AdminNewToolPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/categories").then(r => r.json()).then(d => setCategories(d.categories || [])).catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true); setError("");
    const fd = new FormData(e.currentTarget);
    const body = {
      name: fd.get("name"), shortDescription: fd.get("shortDescription"),
      fullDescription: fd.get("fullDescription"), logoUrl: fd.get("logoUrl"),
      websiteUrl: fd.get("websiteUrl"), affiliateUrl: fd.get("affiliateUrl"),
      pricingType: fd.get("pricingType") || "FREE", categoryId: fd.get("categoryId"),
      status: fd.get("status") || "DRAFT",
      tags: String(fd.get("tags") || "").split(",").map(s => s.trim()).filter(Boolean),
      pros: String(fd.get("pros") || "").split("\n").filter(Boolean),
      cons: String(fd.get("cons") || "").split("\n").filter(Boolean),
      useCases: String(fd.get("useCases") || "").split("\n").filter(Boolean),
      isFeatured: fd.get("isFeatured") === "on", isSponsored: fd.get("isSponsored") === "on",
      startingPrice: parseFloat(String(fd.get("startingPrice"))) || 0,
      currency: fd.get("currency") || "USD",
    };
    try {
      const res = await fetch("/api/admin/tools", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) { const d = await res.json(); setError(d.error || "Failed"); return; }
      router.push("/admin/tools");
    } catch { setError("Network error"); }
    finally { setLoading(false); }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-white">Create Tool</h1>
      {error && <p className="mt-4 rounded-lg bg-red-400/10 border border-red-400/20 px-4 py-2 text-sm text-red-400">{error}</p>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Field label="Name" name="name" required />
        <Field label="Short Description" name="shortDescription" type="textarea" />
        <Field label="Full Description" name="fullDescription" type="textarea" rows={6} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Logo URL" name="logoUrl" />
          <Field label="Website URL" name="websiteUrl" />
        </div>
        <Field label="Affiliate URL" name="affiliateUrl" />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Category</label>
            <select name="categoryId" className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none">
              <option value="">Select...</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Pricing Type</label>
            <select name="pricingType" className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none">
              <option value="FREE">Free</option><option value="FREEMIUM">Freemium</option>
              <option value="PAID">Paid</option><option value="FREE_TRIAL">Free Trial</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Starting Price" name="startingPrice" type="number" />
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Status</label>
            <select name="status" className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white outline-none">
              <option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option>
            </select>
          </div>
        </div>
        <Field label="Tags (comma-separated)" name="tags" />
        <Field label="Pros (one per line)" name="pros" type="textarea" rows={3} />
        <Field label="Cons (one per line)" name="cons" type="textarea" rows={3} />
        <Field label="Use Cases (one per line)" name="useCases" type="textarea" rows={3} />
        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-sm text-zinc-400"><input type="checkbox" name="isFeatured" className="rounded" /> Featured</label>
          <label className="flex items-center gap-2 text-sm text-zinc-400"><input type="checkbox" name="isSponsored" className="rounded" /> Sponsored</label>
        </div>
        <button type="submit" disabled={loading} className="rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-hover disabled:opacity-50">
          {loading ? "Creating..." : "Create Tool"}
        </button>
      </form>
    </div>
  );
}

function Field({ label, name, type = "text", required, rows }: {
  label: string; name: string; type?: string; required?: boolean; rows?: number;
}) {
  const cls = "w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white placeholder:text-zinc-600 outline-none focus:border-primary";
  return (
    <div>
      <label className="block text-sm font-medium text-zinc-400 mb-1">{label}</label>
      {type === "textarea" ? (
        <textarea name={name} rows={rows || 3} className={cls} required={required} />
      ) : (
        <input type={type} name={name} className={cls} required={required} />
      )}
    </div>
  );
}
