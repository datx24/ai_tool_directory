import { ratingStars } from "@/lib/format";

export function StarRating({ rating, size = "md", showValue = false }: {
  rating: number;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
}) {
  const stars = ratingStars(rating);
  const sizeClass = { sm: "text-xs", md: "text-sm", lg: "text-lg" }[size];

  return (
    <span className={`inline-flex items-center gap-0.5 ${sizeClass}`} aria-label={`${rating} out of 5 stars`}>
      {stars.map((type, i) => (
        <span
          key={i}
          className={
            type === "full" ? "text-amber-400" :
            type === "half" ? "text-amber-400/50" :
            "text-zinc-600"
          }
        >
          ★
        </span>
      ))}
      {showValue && (
        <span className="ml-1 text-zinc-400">{rating.toFixed(1)}</span>
      )}
    </span>
  );
}
