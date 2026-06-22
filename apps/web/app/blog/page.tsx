import type { Metadata } from "next";
import Link from "next/link";
import { getBlogPosts } from "@/lib/api";
import { PaginationBar } from "@/components/ui/Pagination";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "AI Tools Blog",
  description: "Latest articles, guides, and reviews about AI tools and technology.",
};

export const dynamic = "force-dynamic";

export default async function BlogPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const params = await searchParams;
  const data = await getBlogPosts(params);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-white">Blog</h1>
      <p className="mt-2 text-zinc-500">Guides, tutorials, and AI industry news</p>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {data.posts.map((post) => (
          <Link key={post.id} href={`/blog/${post.slug}`} className="glass glass-hover group overflow-hidden">
            {post.coverImage && (
              <div className="aspect-video overflow-hidden">
                <img src={post.coverImage} alt={post.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
              </div>
            )}
            <div className="p-5">
              <h2 className="font-semibold text-white group-hover:text-primary transition-colors line-clamp-2">{post.title}</h2>
              {post.excerpt && <p className="mt-2 text-sm text-zinc-500 line-clamp-3">{post.excerpt}</p>}
              <div className="mt-4 flex items-center gap-2 text-xs text-zinc-600">
                <span>{post.author?.name || "Staff"}</span>
                <span>·</span>
                <span>{formatDate(post.publishedAt)}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {data.posts.length === 0 && <p className="py-20 text-center text-zinc-500">No posts yet.</p>}
      <PaginationBar pagination={data.pagination} basePath="/blog" params={params} />
    </div>
  );
}
