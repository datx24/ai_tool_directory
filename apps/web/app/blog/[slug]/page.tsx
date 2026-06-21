import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlogPostBySlug } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { articleSchema, breadcrumbSchema } from "@/lib/seo";

export const revalidate = 1800;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  try {
    const { slug } = await params;
    const { post } = await getBlogPostBySlug(slug);
    return {
      title: post.metaTitle || post.title,
      description: post.metaDescription || post.excerpt || `Read "${post.title}" on AI Tools Blog.`,
      openGraph: { type: "article", images: post.coverImage ? [post.coverImage] : [] },
      alternates: { canonical: `/blog/${post.slug}` },
    };
  } catch { return { title: "Post Not Found" }; }
}

export default async function BlogDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let data;
  try { data = await getBlogPostBySlug(slug); } catch { notFound(); }
  const { post, relatedPosts } = data;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema(post)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(breadcrumbSchema([
          { name: "Home", url: "/" }, { name: "Blog", url: "/blog" }, { name: post.title },
        ])),
      }} />

      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {post.coverImage && (
          <div className="mb-8 aspect-video overflow-hidden rounded-2xl">
            <img src={post.coverImage} alt={post.title} className="h-full w-full object-cover" />
          </div>
        )}
        <h1 className="text-3xl font-bold text-white sm:text-4xl">{post.title}</h1>
        <div className="mt-4 flex items-center gap-3 text-sm text-zinc-500">
          <span>By {post.author?.name || "Staff"}</span>
          <span>·</span>
          <time>{formatDate(post.publishedAt)}</time>
        </div>

        <div className="mt-8 prose prose-invert max-w-none text-zinc-300 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: post.htmlContent || post.content }}
        />
      </article>

      {relatedPosts.length > 0 && (
        <section className="border-t border-border">
          <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
            <h2 className="text-xl font-bold text-white mb-6">Related Posts</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {relatedPosts.map((rp) => (
                <Link key={rp.id} href={`/blog/${rp.slug}`} className="glass glass-hover p-4 group">
                  <h3 className="font-medium text-white text-sm group-hover:text-primary transition-colors line-clamp-2">{rp.title}</h3>
                  <p className="mt-2 text-xs text-zinc-600">{formatDate(rp.publishedAt)}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
