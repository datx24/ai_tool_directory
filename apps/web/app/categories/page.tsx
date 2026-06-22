import type { Metadata } from "next";
import Link from "next/link";
import { getCategories } from "@/lib/api";

export const metadata: Metadata = {
  title: "AI Tool Categories",
  description: "Browse AI tools by category. Find the best tools for writing, design, code, marketing, and more.",
};

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const { categories } = await getCategories();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-white">Categories</h1>
      <p className="mt-2 text-zinc-500">Browse AI tools organized by category</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <Link key={cat.id} href={`/categories/${cat.slug}`} className="glass glass-hover p-6 group">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-2xl">
                {cat.icon || "📂"}
              </span>
              <div>
                <h2 className="font-semibold text-white group-hover:text-primary transition-colors">{cat.name}</h2>
                <p className="text-sm text-zinc-500">{cat.toolCount} tools</p>
              </div>
            </div>
            {cat.description && <p className="mt-3 text-sm text-zinc-500 line-clamp-2">{cat.description}</p>}
          </Link>
        ))}
      </div>
    </div>
  );
}
