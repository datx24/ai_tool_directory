"use client";

import { useEffect, useState } from "react";
import type { AiTool, SearchQuery } from "@/lib/types";

export default function AdminAnalyticsPage() {
  const [toolStats, setToolStats] = useState<AiTool[]>([]);
  const [searches, setSearches] = useState<SearchQuery[]>([]);

  useEffect(() => {
    fetch("/api/admin/analytics").then(r => r.json()).then(d => {
      setToolStats(d.toolStats || []);
      setSearches(d.searches || []);
    }).catch(() => {});
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Analytics</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="glass p-5">
          <h2 className="text-lg font-semibold text-white mb-4">Tool Performance</h2>
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-left text-xs text-zinc-500"><th className="pb-2">Tool</th><th className="pb-2">Views</th><th className="pb-2">Clicks</th></tr></thead>
            <tbody>
              {toolStats.slice(0, 20).map(t => (
                <tr key={t.id} className="border-b border-border/30">
                  <td className="py-2 text-zinc-300">{t.name}</td>
                  <td className="py-2 text-zinc-500">{t.viewCount}</td>
                  <td className="py-2 text-zinc-500">{t.clickCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="glass p-5">
          <h2 className="text-lg font-semibold text-white mb-4">Recent Searches</h2>
          <div className="space-y-2">
            {searches.slice(0, 20).map(s => (
              <div key={s.id} className="flex items-center justify-between text-sm">
                <span className="text-zinc-300">{s.query}</span>
                <span className="text-zinc-500">{s.results} results</span>
              </div>
            ))}
          </div>
          {searches.length === 0 && <p className="text-zinc-500">No search data yet.</p>}
        </div>
      </div>
    </div>
  );
}
