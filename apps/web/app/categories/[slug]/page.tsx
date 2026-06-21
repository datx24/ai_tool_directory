import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategoryBySlug } from "@/lib/api";
import { ToolCard } from "@/components/tools/ToolCard";
import { PaginationBar } from "@/components/ui/Pagination";
import { breadcrumbSchema } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  try {
    const { slug } = await params;
    const { category } = await getCategoryBySlug(slug);
    return {
      title: category.metaTitle || `Best ${category.name} AI Tools`,
      description: category.metaDescription || `Discover the best ${category.name} AI tools. Compare features, pricing, and reviews.`,
      alternates: { canonical: `/categories/${category.slug}` },
    };
  } catch { return { title: "Category Not Found" }; }
}

export default async function CategoryPage({ params, searchParams }: {
  params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  let data;
  try { data = await getCategoryBySlug(slug, sp); } catch { notFound(); }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(breadcrumbSchema([
          { name: "Home", url: "/" }, { name: "Categories", url: "/categories" }, { name: data.category.name },
        ])),
      }} />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-3xl">{data.category.icon || "📂"}</span>
            <h1 className="text-3xl font-bold text-white">{data.category.name}</h1>
          </div>
          {data.category.description && <p className="text-zinc-500 max-w-2xl">{data.category.description}</p>}
          <p className="mt-2 text-sm text-zinc-600">{data.total} tools found</p>
        </div>

        {data.tools.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.tools.map((tool) => <ToolCard key={tool.id} tool={tool} />)}
          </div>
        ) : (
          <p className="py-20 text-center text-zinc-500">No tools found in this category yet.</p>
        )}

        <PaginationBar pagination={data.pagination} basePath={`/categories/${slug}`} params={sp} />
      </div>
    </>
  );
}
