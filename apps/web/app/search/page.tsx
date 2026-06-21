"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { AiTool, BlogPost } from "@/lib/types";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [tools, setTools] = useState<AiTool[]>([]);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q") || "";
    if (q) { setQuery(q); doSearch(q); }
  }, []);

  async function doSearch(q: string) {
    if (!q.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setTools(data.tools || []);
      setPosts(data.posts || []);
      setSearched(true);
    } catch { /* ignore */ }
    setLoading(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    window.history.replaceState(null, "", `/search?q=${encodeURIComponent(query)}`);
    doSearch(query);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-white">Search</h1>
      <form onSubmit={handleSubmit} className="mt-6 flex overflow-hidden rounded-2xl border border-border bg-surface-2/60 focus-within:border-primary/50 transition-colors">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search AI tools..."
          className="flex-1 bg-transparent px-5 py-4 text-white placeholder:text-zinc-500 outline-none"
          autoFocus
        />
        <button type="submit" className="m-1.5 rounded-xl bg-primary px-6 font-semibold text-white hover:bg-primary-hover transition-colors" disabled={loading}>
          {loading ? "..." : "Search"}
        </button>
      </form>

      {searched && (
        <div className="mt-8 space-y-8">
          <section>
            <h2 className="text-lg font-semibold text-white mb-4">Tools ({tools.length})</h2>
            {tools.length > 0 ? (
              <div className="space-y-3">
                {tools.map((tool) => (
                  <Link key={tool.id} href={`/tools/${tool.slug}`} className="glass glass-hover flex items-center gap-4 p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-3 text-xl">
                      {tool.logoUrl ? <img src={tool.logoUrl} alt="" className="h-7 w-7 rounded object-contain" /> : "🤖"}
                    </span>
                    <div>
                      <h3 className="font-medium text-white">{tool.name}</h3>
                      <p className="text-sm text-zinc-500 line-clamp-1">{tool.shortDescription}</p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : <p className="text-zinc-500">No tools found.</p>}
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-4">Blog Posts ({posts.length})</h2>
            {posts.length > 0 ? (
              <div className="space-y-3">
                {posts.map((post) => (
                  <Link key={post.id} href={`/blog/${post.slug}`} className="glass glass-hover block p-4">
                    <h3 className="font-medium text-white">{post.title}</h3>
                    {post.excerpt && <p className="mt-1 text-sm text-zinc-500 line-clamp-1">{post.excerpt}</p>}
                  </Link>
                ))}
              </div>
            ) : <p className="text-zinc-500">No posts found.</p>}
          </section>
        </div>
      )}
    </div>
  );
}
