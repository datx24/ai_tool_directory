import Link from "next/link";
import type { AiTool } from "@/lib/types";
import { formatPrice, pricingLabel, pricingColor, truncate } from "@/lib/format";
import { StarRating } from "@/components/ui/StarRating";

export function ToolCard({ tool }: { tool: AiTool }) {
  return (
    <Link
      href={`/tools/${tool.slug}`}
      className="glass glass-hover group flex flex-col overflow-hidden"
    >
      <div className="flex items-start gap-4 p-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface-3 text-2xl">
          {tool.logoUrl ? (
            <img src={tool.logoUrl} alt={tool.name} className="h-8 w-8 rounded-lg object-contain" />
          ) : (
            <span>🤖</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-semibold text-white group-hover:text-primary transition-colors">
              {tool.name}
            </h3>
            {tool.isFeatured && (
              <span className="shrink-0 rounded-full bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold text-amber-400 border border-amber-400/20">
                ★ Featured
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-zinc-500 line-clamp-2">
            {truncate(tool.shortDescription, 100)}
          </p>
        </div>
      </div>

      <div className="mt-auto border-t border-border px-5 py-3">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <span className={`rounded-full border px-2 py-0.5 font-medium ${pricingColor(tool.pricingType)}`}>
              {pricingLabel(tool.pricingType)}
            </span>
            {tool.category && (
              <span className="text-zinc-500">{tool.category.name}</span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <StarRating rating={tool.ratingAverage} size="sm" />
            <span className="text-zinc-500">({tool.ratingCount})</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
