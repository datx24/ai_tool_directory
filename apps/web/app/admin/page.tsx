"use client";

import { useEffect, useState } from "react";
import type { DashboardStats } from "@/lib/types";

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    fetch("/api/admin/dashboard").then(r => r.json()).then(d => setStats(d.stats)).catch(() => {});
  }, []);

  if (!stats) return <div className="text-zinc-500">Loading dashboard...</div>;

  const cards = [
    { label: "Published Tools", value: stats.totalTools, icon: "🛠", color: "text-primary" },
    { label: "Pending Reviews", value: stats.pendingReviews, icon: "⏳", color: "text-amber-400" },
    { label: "Affiliate Clicks", value: stats.totalClicks, icon: "🔗", color: "text-accent" },
    { label: "Active Ads", value: stats.activeAds, icon: "📢", color: "text-emerald-400" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Dashboard</h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="glass p-5">
            <div className="flex items-center justify-between">
              <span className="text-2xl">{card.icon}</span>
              <span className={`text-2xl font-bold ${card.color}`}>{card.value}</span>
            </div>
            <p className="mt-2 text-sm text-zinc-500">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="glass p-5">
          <h2 className="text-lg font-semibold text-white mb-4">Top by Clicks</h2>
          <div className="space-y-3">
            {stats.topByClicks?.map((tool) => (
              <div key={tool.id} className="flex items-center justify-between text-sm">
                <span className="text-zinc-300">{tool.name}</span>
                <span className="text-zinc-500">{tool.clickCount} clicks</span>
              </div>
            ))}
          </div>
        </div>
        <div className="glass p-5">
          <h2 className="text-lg font-semibold text-white mb-4">Top by Views</h2>
          <div className="space-y-3">
            {stats.topByViews?.map((tool) => (
              <div key={tool.id} className="flex items-center justify-between text-sm">
                <span className="text-zinc-300">{tool.name}</span>
                <span className="text-zinc-500">{tool.viewCount} views</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
