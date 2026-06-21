import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getToolBySlug } from "@/lib/api";
import { ToolCard } from "@/components/tools/ToolCard";
import { StarRating } from "@/components/ui/StarRating";
import { formatPrice, pricingLabel, pricingColor, formatDate } from "@/lib/format";
import { toolSchema, breadcrumbSchema } from "@/lib/seo";

export const revalidate = 1800;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  try {
    const { slug } = await params;
    const { tool } = await getToolBySlug(slug);
    return {
      title: tool.metaTitle || `${tool.name} — Review, Pricing & Alternatives`,
      description: tool.metaDescription || tool.shortDescription || `Discover ${tool.name}. Read reviews, compare pricing, and find alternatives.`,
      openGraph: { images: tool.logoUrl ? [tool.logoUrl] : [] },
      alternates: { canonical: `/tools/${tool.slug}` },
    };
  } catch {
    return { title: "Tool Not Found" };
  }
}

export default async function ToolDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let data;
  try {
    data = await getToolBySlug(slug);
  } catch {
    notFound();
  }
  const { tool, alternatives } = data;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(toolSchema(tool)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(breadcrumbSchema([
          { name: "Home", url: "/" }, { name: "Tools", url: "/tools" },
          { name: tool.category?.name || "Category", url: `/categories/${tool.category?.slug}` },
          { name: tool.name },
        ])),
      }} />

      {/* Hero */}
      <section className="border-b border-border bg-surface-2/30">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-surface-3 text-4xl">
              {tool.logoUrl ? <img src={tool.logoUrl} alt={tool.name} className="h-14 w-14 rounded-xl object-contain" /> : "🤖"}
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-bold text-white">{tool.name}</h1>
                <span className={`rounded-full border px-3 py-1 text-sm font-medium ${pricingColor(tool.pricingType)}`}>
                  {pricingLabel(tool.pricingType)}
                </span>
                {tool.isFeatured && <span className="rounded-full bg-amber-400/10 px-3 py-1 text-xs font-bold text-amber-400 border border-amber-400/20">★ Featured</span>}
              </div>
              {tool.shortDescription && <p className="mt-3 text-zinc-400 max-w-2xl">{tool.shortDescription}</p>}
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <StarRating rating={tool.ratingAverage} size="md" showValue />
                  <span className="text-sm text-zinc-500">({tool.ratingCount} reviews)</span>
                </div>
                {tool.category && (
                  <Link href={`/categories/${tool.category.slug}`} className="rounded-full bg-surface-3 px-3 py-1 text-xs text-zinc-400 hover:text-primary transition-colors">
                    {tool.category.name}
                  </Link>
                )}
                {tool.startingPrice != null && tool.startingPrice > 0 && (
                  <span className="text-sm text-zinc-400">From {formatPrice(tool.startingPrice, tool.currency)}</span>
                )}
              </div>
              <div className="mt-5 flex gap-3">
                {tool.affiliateUrl && (
                  <a href={`/api/go/${tool.slug}`} target="_blank" rel="noopener noreferrer"
                    className="rounded-xl bg-primary px-6 py-3 font-semibold text-white transition-colors hover:bg-primary-hover">
                    Visit {tool.name} →
                  </a>
                )}
                {tool.websiteUrl && !tool.affiliateUrl && (
                  <a href={tool.websiteUrl} target="_blank" rel="noopener noreferrer"
                    className="rounded-xl bg-primary px-6 py-3 font-semibold text-white transition-colors hover:bg-primary-hover">
                    Visit Website →
                  </a>
                )}
                <Link href={`/tools/${tool.slug}/review`} className="rounded-xl border border-border px-6 py-3 font-semibold text-zinc-300 transition-colors hover:border-primary/40 hover:text-white">
                  Write Review
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-10">
            {/* Overview */}
            {tool.fullDescription && (
              <section>
                <h2 className="text-xl font-bold text-white mb-4">Overview</h2>
                <div className="prose prose-invert max-w-none text-zinc-400 leading-relaxed whitespace-pre-line">
                  {tool.fullDescription}
                </div>
              </section>
            )}

            {/* Use Cases */}
            {tool.useCases?.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-white mb-4">Use Cases</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {tool.useCases.map((uc, i) => (
                    <div key={i} className="glass p-4 text-sm text-zinc-400">
                      <span className="mr-2 text-accent">✦</span>{uc}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Pros & Cons */}
            {(tool.pros?.length > 0 || tool.cons?.length > 0) && (
              <section className="grid gap-4 sm:grid-cols-2">
                {tool.pros?.length > 0 && (
                  <div>
                    <h2 className="text-xl font-bold text-white mb-4">Pros</h2>
                    <ul className="space-y-2">
                      {tool.pros.map((pro, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-zinc-400">
                          <span className="mt-0.5 text-emerald-400">✓</span>{pro}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {tool.cons?.length > 0 && (
                  <div>
                    <h2 className="text-xl font-bold text-white mb-4">Cons</h2>
                    <ul className="space-y-2">
                      {tool.cons.map((con, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-zinc-400">
                          <span className="mt-0.5 text-red-400">✗</span>{con}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {/* Pricing Plans */}
            {tool.pricingPlans && tool.pricingPlans.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-white mb-4">Pricing Plans</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {tool.pricingPlans.map((plan) => (
                    <div key={plan.id} className={`glass p-5 ${plan.isPopular ? "border-primary" : ""}`}>
                      {plan.isPopular && <span className="mb-2 inline-block rounded-full bg-primary/10 px-3 py-0.5 text-xs font-bold text-primary">Popular</span>}
                      <h3 className="font-semibold text-white">{plan.name}</h3>
                      <p className="mt-1 text-2xl font-bold text-white">
                        {formatPrice(plan.price, plan.currency)}
                        {plan.billingCycle && <span className="text-sm font-normal text-zinc-500">/{plan.billingCycle}</span>}
                      </p>
                      {plan.features?.length > 0 && (
                        <ul className="mt-4 space-y-2">
                          {plan.features.map((f, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-zinc-400">
                              <span className="text-emerald-400">✓</span>{f}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Reviews */}
            {tool.reviews && tool.reviews.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-white mb-4">Reviews</h2>
                <div className="space-y-4">
                  {tool.reviews.map((review) => (
                    <div key={review.id} className="glass p-5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
                            {review.user?.name?.charAt(0) || "U"}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-white">{review.user?.name || "Anonymous"}</p>
                            <p className="text-xs text-zinc-500">{formatDate(review.createdAt)}</p>
                          </div>
                        </div>
                        <StarRating rating={review.rating} size="sm" />
                      </div>
                      <h4 className="mt-3 font-medium text-white">{review.title}</h4>
                      <p className="mt-2 text-sm text-zinc-400">{review.content}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            {/* Tags */}
            {tool.tags?.length > 0 && (
              <div className="glass p-5">
                <h3 className="text-sm font-semibold text-zinc-300 mb-3">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {tool.tags.map((tag, i) => (
                    <span key={i} className="rounded-full bg-surface-3 px-3 py-1 text-xs text-zinc-500">{tag}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Info */}
            <div className="glass p-5 space-y-3">
              <h3 className="text-sm font-semibold text-zinc-300">Quick Info</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-zinc-500">Category</span><span className="text-white">{tool.category?.name}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">Pricing</span><span className="text-white">{pricingLabel(tool.pricingType)}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">Rating</span><span className="text-white">{tool.ratingAverage.toFixed(1)}/5</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">Reviews</span><span className="text-white">{tool.ratingCount}</span></div>
              </div>
            </div>
          </aside>
        </div>

        {/* Alternatives */}
        {alternatives.length > 0 && (
          <section className="mt-12 border-t border-border pt-10">
            <h2 className="text-xl font-bold text-white mb-6">Alternatives to {tool.name}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {alternatives.map((alt) => (
                <ToolCard key={alt.id} tool={alt} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
