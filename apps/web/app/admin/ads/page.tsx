"use client";

import { useEffect, useState } from "react";
import type { AdBanner } from "@/lib/types";

export default function AdminAdsPage() {
  const [ads, setAds] = useState<AdBanner[]>([]);

  useEffect(() => {
    fetch("/api/admin/ads").then(r => r.json()).then(d => setAds(d.ads || [])).catch(() => {});
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Delete?")) return;
    await fetch(`/api/admin/ads/${id}`, { method: "DELETE" });
    setAds(ads.filter(a => a.id !== id));
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Manage Ads</h1>
      <div className="mt-6 glass overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-left text-xs font-semibold uppercase text-zinc-500">
              <th className="px-4 py-3">Title</th><th className="px-4 py-3">Placement</th><th className="px-4 py-3">Active</th><th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {ads.map(ad => (
              <tr key={ad.id} className="border-b border-border/50">
                <td className="px-4 py-3 text-sm text-white">{ad.title}</td>
                <td className="px-4 py-3 text-sm text-zinc-500">{ad.placement}</td>
                <td className="px-4 py-3"><span className={`text-xs ${ad.isActive ? "text-emerald-400" : "text-zinc-500"}`}>{ad.isActive ? "Active" : "Inactive"}</span></td>
                <td className="px-4 py-3 text-right"><button onClick={() => handleDelete(ad.id)} className="text-xs text-red-400 hover:underline">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {ads.length === 0 && <p className="p-8 text-center text-zinc-500">No ads.</p>}
      </div>
    </div>
  );
}
