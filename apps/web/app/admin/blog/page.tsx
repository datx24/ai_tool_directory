"use client";

import { useEffect, useState } from "react";
import type { BlogPost } from "@/lib/types";

export default function AdminBlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    fetch("/api/admin/blog").then(r => r.json()).then(d => setPosts(d.posts || [])).catch(() => {});
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Delete?")) return;
    await fetch(`/api/admin/blog/${id}`, { method: "DELETE" });
    setPosts(posts.filter(p => p.id !== id));
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Manage Blog Posts</h1>
      <div className="mt-6 glass overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-left text-xs font-semibold uppercase text-zinc-500">
              <th className="px-4 py-3">Title</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {posts.map(post => (
              <tr key={post.id} className="border-b border-border/50">
                <td className="px-4 py-3 text-sm text-white">{post.title}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs ${post.status === "PUBLISHED" ? "bg-emerald-400/10 text-emerald-400" : "bg-zinc-400/10 text-zinc-400"}`}>{post.status}</span></td>
                <td className="px-4 py-3 text-right"><button onClick={() => handleDelete(post.id)} className="text-xs text-red-400 hover:underline">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {posts.length === 0 && <p className="p-8 text-center text-zinc-500">No posts.</p>}
      </div>
    </div>
  );
}
