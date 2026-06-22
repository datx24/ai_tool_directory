import type { Metadata } from "next";
import Link from "next/link";
import { getComparisons } from "@/lib/api";
import { truncate } from "@/lib/format";

export const metadata: Metadata = {
  title: "AI Tool Comparisons",
  description: "Compare the best AI tools side by side. Features, pricing, pros & cons.",
};

export const dynamic = "force-dynamic";

export default async function ComparePage() {
  const { comparisons } = await getComparisons();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-white">AI Tool Comparisons</h1>
      <p className="mt-2 text-zinc-500">Compare the best AI tools side by side</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {comparisons.map((comp) => (
          <Link key={comp.id} href={`/compare/${comp.slug}`} className="glass glass-hover p-6 group">
            <h2 className="font-semibold text-white group-hover:text-primary transition-colors">{comp.title}</h2>
            {comp.description && <p className="mt-2 text-sm text-zinc-500 line-clamp-2">{truncate(comp.description, 120)}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {comp.tools?.slice(0, 4).map((ct) => (
                <span key={ct.id} className="rounded-full bg-surface-3 px-3 py-1 text-xs text-zinc-400">{ct.tool.name}</span>
              ))}
            </div>
          </Link>
        ))}
      </div>

      {comparisons.length === 0 && <p className="py-20 text-center text-zinc-500">No comparisons available yet.</p>}
    </div>
  );
}
