import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

const ADMIN_NAV = [
  { label: "Dashboard", href: "/admin", icon: "📊" },
  { label: "Tools", href: "/admin/tools", icon: "🛠" },
  { label: "Categories", href: "/admin/categories", icon: "📂" },
  { label: "Reviews", href: "/admin/reviews", icon: "⭐" },
  { label: "Comparisons", href: "/admin/comparisons", icon: "⚖️" },
  { label: "Blog", href: "/admin/blog", icon: "📝" },
  { label: "Crawler", href: "/admin/crawler", icon: "🕷️" },
  { label: "Pending", href: "/admin/crawler/pending", icon: "📋", indent: true },
  { label: "Sources", href: "/admin/crawler/data-sources", icon: "🔗", indent: true },
  { label: "Ads", href: "/admin/ads", icon: "📢" },
  { label: "Analytics", href: "/admin/analytics", icon: "📈" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      <aside className="hidden w-56 shrink-0 border-r border-border bg-surface-2/50 p-4 md:block">
        <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">Admin Panel</p>
        <nav className="space-y-1">
          {ADMIN_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-400 transition-colors hover:bg-surface-3 hover:text-white ${"indent" in item && item.indent ? "pl-8 text-xs" : ""}`}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-6 border-t border-border pt-4">
          <Link href="/" className="flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-300 transition-colors">
            ← Back to Site
          </Link>
        </div>
      </aside>
      <div className="flex-1 p-6 lg:p-8">{children}</div>
    </div>
  );
}
