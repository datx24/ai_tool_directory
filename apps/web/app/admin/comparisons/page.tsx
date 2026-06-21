"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Comparison } from "@/lib/types";

export default function AdminComparisonsPage() {
  const [comparisons, setComparisons] = useState<Comparison[]>([]);

  useEffect(() => {
    fetch("/api/admin/comparisons").then(r => r.json()).then(d => setComparisons(d.comparisons || [])).catch(() => {});
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Delete?")) return;
    await fetch(`/api/admin/comparisons/${id}`, { method: "DELETE" });
    setComparisons(comparisons.filter(c => c.id !== id));
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Manage Comparisons</h1>
      <div className="mt-6 space-y-3">
        {comparisons.map(comp => (
          <div key={comp.id} className="glass p-4 flex items-center justify-between">
            <div>
              <h3 className="font-medium text-white">{comp.title}</h3>
              <span className={`text-xs ${comp.status === "PUBLISHED" ? "text-emerald-400" : "text-zinc-500"}`}>{comp.status}</span>
            </div>
            <button onClick={() => handleDelete(comp.id)} className="text-xs text-red-400 hover:underline">Delete</button>
          </div>
        ))}
        {comparisons.length === 0 && <p className="text-center text-zinc-500">No comparisons.</p>}
      </div>
    </div>
  );
}
