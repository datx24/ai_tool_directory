import type { Metadata } from "next";
import Link from "next/link";
import { getTools } from "@/lib/api";
import { ToolCard } from "@/components/tools/ToolCard";
import { PaginationBar } from "@/components/ui/Pagination";
import { pricingLabel } from "@/lib/format";
import type { PricingType } from "@/lib/types";

export const metadata: Metadata = {
  title: "Browse All AI Tools",
  description: "Explore our comprehensive directory of AI tools. Filter by category, pricing, and rating.",
};

export const dynamic = "force-dynamic";

const PRICING_TYPES: PricingType[] = ["FREE", "FREEMIUM", "PAID", "FREE_TRIAL"];
const SORT_OPTIONS = [
  { value: "popular", label: "Popular" },
  { value: "newest", label: "Newest" },
  { value: "rating", label: "Top Rated" },
  { value: "name", label: "A-Z" },
];

export default async function ToolsPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const params = await searchParams;
  const data = await getTools(params);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">AI Tools Directory</h1>
        <p className="mt-2 text-zinc-500">Browse {data.total} tools across all categories</p>
      </div>

      {/* Filters */}
      <div className="mb-8 flex flex-wrap items-center gap-3">
        {/* Categories */}
        <div className="flex flex-wrap gap-2">
          <Link
            href="/tools"
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              !params.category ? "border-primary bg-primary/10 text-primary" : "border-border text-zinc-500 hover:border-primary/40"
            }`}
          >
            All
          </Link>
          {data.categories.slice(0, 8).map((cat) => (
            <Link
              key={cat.id}
              href={`/tools?category=${cat.slug}`}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                params.category === cat.slug ? "border-primary bg-primary/10 text-primary" : "border-border text-zinc-500 hover:border-primary/40"
              }`}
            >
              {cat.name}
            </Link>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {/* Pricing filter */}
          {PRICING_TYPES.map((pt) => (
            <Link
              key={pt}
              href={`/tools?pricing_type=${pt}${params.category ? `&category=${params.category}` : ""}`}
              className={`hidden rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:block ${
                params.pricing_type === pt ? "border-primary bg-primary/10 text-primary" : "border-border text-zinc-500 hover:border-primary/40"
              }`}
            >
              {pricingLabel(pt)}
            </Link>
          ))}

          {/* Sort */}
          <div className="flex rounded-lg border border-border">
            {SORT_OPTIONS.map((opt) => (
              <Link
                key={opt.value}
                href={`/tools?sort=${opt.value}${params.category ? `&category=${params.category}` : ""}${params.pricing_type ? `&pricing_type=${params.pricing_type}` : ""}`}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                  (params.sort || "popular") === opt.value ? "bg-primary/10 text-primary" : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {opt.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Tool Grid */}
      {data.tools.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.tools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center">
          <p className="text-lg text-zinc-500">No tools found matching your criteria.</p>
          <Link href="/tools" className="mt-4 inline-block text-primary hover:underline">Clear filters</Link>
        </div>
      )}

      <PaginationBar pagination={data.pagination} basePath="/tools" params={params} />
    </div>
  );
}
