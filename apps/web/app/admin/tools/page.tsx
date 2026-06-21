"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { AiTool } from "@/lib/types";

export default function AdminToolsPage() {
  const [tools, setTools] = useState<AiTool[]>([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetch("/api/admin/tools").then(r => r.json()).then(d => { setTools(d.tools || []); setTotal(d.total || 0); }).catch(() => {});
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Delete this tool?")) return;
    await fetch(`/api/admin/tools/${id}`, { method: "DELETE" });
    setTools(tools.filter(t => t.id !== id));
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Manage Tools</h1>
          <p className="text-sm text-zinc-500">{total} total</p>
        </div>
        <Link href="/admin/tools/new" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover transition-colors">
          + Add Tool
        </Link>
      </div>

      <div className="mt-6 glass overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-left text-xs font-semibold uppercase text-zinc-500">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3 hidden sm:table-cell">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tools.map((tool) => (
              <tr key={tool.id} className="border-b border-border/50 hover:bg-surface-3/30 transition-colors">
                <td className="px-4 py-3 text-sm text-white">{tool.name}</td>
                <td className="px-4 py-3 text-sm text-zinc-500 hidden sm:table-cell">{tool.category?.name}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    tool.status === "PUBLISHED" ? "bg-emerald-400/10 text-emerald-400" :
                    tool.status === "DRAFT" ? "bg-zinc-400/10 text-zinc-400" : "bg-red-400/10 text-red-400"
                  }`}>{tool.status}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/tools/${tool.id}/edit`} className="mr-2 text-xs text-primary hover:underline">Edit</Link>
                  <button onClick={() => handleDelete(tool.id)} className="text-xs text-red-400 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {tools.length === 0 && <p className="p-8 text-center text-zinc-500">No tools yet.</p>}
      </div>
    </div>
  );
}
