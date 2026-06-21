import Link from "next/link";
import { getHomeData } from "@/lib/api";
import { ToolCard } from "@/components/tools/ToolCard";
import { StarRating } from "@/components/ui/StarRating";
import { formatDate, truncate } from "@/lib/format";

export const revalidate = 3600;

export default async function HomePage() {
  const data = await getHomeData();

  return (
    <>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
              <span className="gradient-text">Find the Best AI Tools</span>
              <br />
              <span className="text-white">for Your Workflow</span>
            </h1>
            <p className="mt-5 text-lg text-zinc-400 sm:text-xl">
              Discover, compare pricing, and read honest reviews of {data.categories.reduce((sum, c) => sum + c.toolCount, 0)}+ AI tools across {data.categories.length} categories.
            </p>

            {/* Search Bar */}
            <div className="mt-8">
              <form action="/search" method="GET" className="mx-auto flex max-w-xl overflow-hidden rounded-2xl border border-border bg-surface-2/60 backdrop-blur-sm focus-within:border-primary/50 transition-colors">
                <input
                  type="text"
                  name="q"
                  placeholder="Search AI tools, e.g. ChatGPT, image generator..."
                  className="flex-1 bg-transparent px-5 py-4 text-white placeholder:text-zinc-500 outline-none"
                />
                <button type="submit" className="m-1.5 rounded-xl bg-primary px-6 font-semibold text-white transition-colors hover:bg-primary-hover">
                  Search
                </button>
              </form>
            </div>

            {/* Category Chips */}
            {data.categories.length > 0 && (
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {data.categories.slice(0, 8).map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    className="rounded-full border border-border bg-surface-2/40 px-4 py-1.5 text-sm text-zinc-400 transition-all hover:border-primary/40 hover:text-primary"
                  >
                    {cat.icon && <span className="mr-1">{cat.icon}</span>}
                    {cat.name}
                    <span className="ml-1 text-xs text-zinc-600">({cat.toolCount})</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Featured Tools */}
      {data.featuredTools.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">Featured Tools</h2>
              <p className="mt-1 text-sm text-zinc-500">Hand-picked top AI tools</p>
            </div>
            <Link href="/tools" className="text-sm font-medium text-primary hover:text-primary-hover transition-colors">
              View All →
            </Link>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.featuredTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </section>
      )}

      {/* Latest Tools */}
      {data.latestTools.length > 0 && (
        <section className="border-t border-border bg-surface-2/30">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white">Trending AI Tools</h2>
                <p className="mt-1 text-sm text-zinc-500">Recently added and popular</p>
              </div>
              <Link href="/tools?sort=newest" className="text-sm font-medium text-primary hover:text-primary-hover transition-colors">
                See More →
              </Link>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.latestTools.map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Comparisons */}
      {data.comparisons.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">Popular Comparisons</h2>
              <p className="mt-1 text-sm text-zinc-500">Side-by-side AI tool comparisons</p>
            </div>
            <Link href="/compare" className="text-sm font-medium text-primary hover:text-primary-hover transition-colors">
              All Comparisons →
            </Link>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {data.comparisons.map((comp) => (
              <Link
                key={comp.id}
                href={`/compare/${comp.slug}`}
                className="glass glass-hover p-5"
              >
                <h3 className="font-semibold text-white">{comp.title}</h3>
                {comp.description && (
                  <p className="mt-2 text-sm text-zinc-500 line-clamp-2">{truncate(comp.description, 120)}</p>
                )}
                <div className="mt-3 flex items-center gap-2">
                  {comp.tools?.slice(0, 3).map((ct) => (
                    <span key={ct.id} className="rounded-full bg-surface-3 px-3 py-1 text-xs text-zinc-400">
                      {ct.tool.name}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Latest Reviews */}
      {data.latestReviews.length > 0 && (
        <section className="border-t border-border bg-surface-2/30">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-white">Latest Reviews</h2>
            <p className="mt-1 text-sm text-zinc-500">What users are saying</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {data.latestReviews.map((review) => (
                <div key={review.id} className="glass p-5">
                  <div className="flex items-center gap-2">
                    <StarRating rating={review.rating} size="sm" />
                    <span className="text-xs text-zinc-500">{formatDate(review.createdAt)}</span>
                  </div>
                  <h4 className="mt-2 font-medium text-white text-sm">{review.title}</h4>
                  <p className="mt-1 text-xs text-zinc-500 line-clamp-3">{review.content}</p>
                  <p className="mt-3 text-xs text-zinc-600">
                    {review.user?.name} on <span className="text-primary">{review.tool?.name}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Blog */}
      {data.latestPosts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">From the Blog</h2>
              <p className="mt-1 text-sm text-zinc-500">Guides, tutorials, and AI news</p>
            </div>
            <Link href="/blog" className="text-sm font-medium text-primary hover:text-primary-hover transition-colors">
              All Posts →
            </Link>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.latestPosts.map((post) => (
              <Link key={post.id} href={`/blog/${post.slug}`} className="glass glass-hover group overflow-hidden">
                {post.coverImage && (
                  <div className="aspect-video overflow-hidden">
                    <img src={post.coverImage} alt={post.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  </div>
                )}
                <div className="p-4">
                  <h3 className="font-semibold text-white text-sm group-hover:text-primary transition-colors line-clamp-2">{post.title}</h3>
                  {post.excerpt && <p className="mt-2 text-xs text-zinc-500 line-clamp-2">{post.excerpt}</p>}
                  <p className="mt-3 text-xs text-zinc-600">{formatDate(post.publishedAt)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="border-t border-border bg-gradient-to-r from-primary/5 to-accent/5">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Know a Great AI Tool?</h2>
          <p className="mt-3 text-zinc-400">Help the community discover it. Submit tools or share your experience.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/tools" className="rounded-xl bg-primary px-6 py-3 font-semibold text-white transition-colors hover:bg-primary-hover">
              Browse Tools
            </Link>
            <Link href="/compare" className="rounded-xl border border-border bg-surface-2 px-6 py-3 font-semibold text-zinc-300 transition-colors hover:border-primary/40 hover:text-white">
              Compare Tools
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
