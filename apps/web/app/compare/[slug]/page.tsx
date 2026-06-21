import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getComparisonBySlug } from "@/lib/api";
import { StarRating } from "@/components/ui/StarRating";
import { formatPrice, pricingLabel, pricingColor } from "@/lib/format";

export const revalidate = 1800;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  try {
    const { slug } = await params;
    const { comparison } = await getComparisonBySlug(slug);
    return {
      title: comparison.metaTitle || comparison.title,
      description: comparison.metaDescription || comparison.description || `Compare AI tools: ${comparison.title}`,
    };
  } catch { return { title: "Comparison Not Found" }; }
}

export default async function ComparisonDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let data;
  try { data = await getComparisonBySlug(slug); } catch { notFound(); }
  const { comparison, tools } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-white">{comparison.title}</h1>
      {comparison.description && <p className="mt-3 text-zinc-400 max-w-3xl">{comparison.description}</p>}

      {/* Comparison Table */}
      {tools.length > 0 && (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-border">
                <th className="p-4 text-left text-sm font-semibold text-zinc-400">Feature</th>
                {tools.map((tool) => (
                  <th key={tool.id} className="p-4 text-center text-sm font-semibold text-white min-w-[180px]">
                    <Link href={`/tools/${tool.slug}`} className="hover:text-primary transition-colors">
                      <div className="flex flex-col items-center gap-2">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-3 text-xl">
                          {tool.logoUrl ? <img src={tool.logoUrl} alt="" className="h-7 w-7 rounded object-contain" /> : "🤖"}
                        </span>
                        {tool.name}
                      </div>
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border/50">
                <td className="p-4 text-sm text-zinc-400">Pricing</td>
                {tools.map((t) => (
                  <td key={t.id} className="p-4 text-center">
                    <span className={`rounded-full border px-3 py-1 text-xs font-medium ${pricingColor(t.pricingType)}`}>
                      {pricingLabel(t.pricingType)}
                    </span>
                  </td>
                ))}
              </tr>
              <tr className="border-b border-border/50">
                <td className="p-4 text-sm text-zinc-400">Starting Price</td>
                {tools.map((t) => (
                  <td key={t.id} className="p-4 text-center text-sm text-white">{formatPrice(t.startingPrice, t.currency)}</td>
                ))}
              </tr>
              <tr className="border-b border-border/50">
                <td className="p-4 text-sm text-zinc-400">Rating</td>
                {tools.map((t) => (
                  <td key={t.id} className="p-4 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <StarRating rating={t.ratingAverage} size="sm" />
                      <span className="text-xs text-zinc-500">{t.ratingAverage.toFixed(1)} ({t.ratingCount})</span>
                    </div>
                  </td>
                ))}
              </tr>
              <tr className="border-b border-border/50">
                <td className="p-4 text-sm text-zinc-400">Category</td>
                {tools.map((t) => (
                  <td key={t.id} className="p-4 text-center text-sm text-zinc-300">{t.category?.name || "—"}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-sm text-zinc-400">Visit</td>
                {tools.map((t) => (
                  <td key={t.id} className="p-4 text-center">
                    <Link href={`/tools/${t.slug}`} className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover transition-colors">
                      View Details
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {comparison.conclusion && (
        <section className="mt-10 glass p-6">
          <h2 className="text-xl font-bold text-white mb-3">Conclusion</h2>
          <p className="text-zinc-400 leading-relaxed">{comparison.conclusion}</p>
        </section>
      )}
    </div>
  );
}
