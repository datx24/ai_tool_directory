"use client";

import { useEffect, useState } from "react";
import type { Category } from "@/lib/types";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    fetch("/api/admin/categories").then(r => r.json()).then(d => setCategories(d.categories || [])).catch(() => {});
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Delete this category?")) return;
    const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    if (res.ok) setCategories(categories.filter(c => c.id !== id));
    else { const d = await res.json(); alert(d.error || "Failed"); }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Manage Categories</h1>
      <div className="mt-6 glass overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-left text-xs font-semibold uppercase text-zinc-500">
              <th className="px-4 py-3">Name</th><th className="px-4 py-3">Slug</th><th className="px-4 py-3">Tools</th><th className="px-4 py-3">Order</th><th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => (
              <tr key={cat.id} className="border-b border-border/50">
                <td className="px-4 py-3 text-sm text-white">{cat.icon} {cat.name}</td>
                <td className="px-4 py-3 text-sm text-zinc-500">{cat.slug}</td>
                <td className="px-4 py-3 text-sm text-zinc-500">{cat.toolCount}</td>
                <td className="px-4 py-3 text-sm text-zinc-500">{cat.sortOrder}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => handleDelete(cat.id)} className="text-xs text-red-400 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {categories.length === 0 && <p className="p-8 text-center text-zinc-500">No categories.</p>}
      </div>
    </div>
  );
}
