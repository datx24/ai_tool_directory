import Link from "next/link";
import type { Pagination } from "@/lib/types";

export function PaginationBar({ pagination, basePath, params }: {
  pagination: Pagination;
  basePath: string;
  params?: Record<string, string>;
}) {
  if (pagination.totalPages <= 1) return null;

  function pageUrl(page: number) {
    const p = new URLSearchParams(params || {});
    p.set("page", String(page));
    return `${basePath}?${p.toString()}`;
  }

  const pages: (number | "...")[] = [];
  const { currentPage: cur, totalPages: total } = pagination;

  if (total <= 7) {
    for (let i = 1; i <= total; i++) pages.push(i);
  } else {
    pages.push(1);
    if (cur > 3) pages.push("...");
    for (let i = Math.max(2, cur - 1); i <= Math.min(total - 1, cur + 1); i++) pages.push(i);
    if (cur < total - 2) pages.push("...");
    pages.push(total);
  }

  return (
    <nav className="flex items-center justify-center gap-1 py-8" aria-label="Pagination">
      {pagination.hasPrev && (
        <Link href={pageUrl(pagination.prevPage)} className="rounded-lg px-3 py-2 text-sm text-zinc-400 transition-colors hover:bg-surface-3 hover:text-white">
          ← Prev
        </Link>
      )}
      {pages.map((page, i) =>
        page === "..." ? (
          <span key={`dots-${i}`} className="px-2 text-zinc-600">…</span>
        ) : (
          <Link
            key={`page-${page}`}
            href={pageUrl(page)}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              page === cur
                ? "bg-primary text-white"
                : "text-zinc-400 hover:bg-surface-3 hover:text-white"
            }`}
          >
            {page}
          </Link>
        )
      )}
      {pagination.hasNext && (
        <Link href={pageUrl(pagination.nextPage)} className="rounded-lg px-3 py-2 text-sm text-zinc-400 transition-colors hover:bg-surface-3 hover:text-white">
          Next →
        </Link>
      )}
    </nav>
  );
}
