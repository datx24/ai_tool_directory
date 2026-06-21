import type { PricingType } from "./types";

export function formatPrice(price: number | null, currency = "USD"): string {
  if (!price || price === 0) return "Free";
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(price);
}

export function formatDate(dateStr: string | null): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });
}

export function truncate(text: string | null, length = 120): string {
  if (!text) return "";
  if (text.length <= length) return text;
  const truncated = text.substring(0, length);
  const lastSpace = truncated.lastIndexOf(" ");
  return (lastSpace > 0 ? truncated.substring(0, lastSpace) : truncated) + "...";
}

export function pricingLabel(type: PricingType): string {
  const labels: Record<PricingType, string> = {
    FREE: "Free", FREEMIUM: "Freemium", PAID: "Paid", FREE_TRIAL: "Free Trial",
  };
  return labels[type] || type;
}

export function pricingColor(type: PricingType): string {
  const colors: Record<PricingType, string> = {
    FREE: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
    FREEMIUM: "text-sky-400 bg-sky-400/10 border-sky-400/20",
    PAID: "text-amber-400 bg-amber-400/10 border-amber-400/20",
    FREE_TRIAL: "text-violet-400 bg-violet-400/10 border-violet-400/20",
  };
  return colors[type] || "text-zinc-400 bg-zinc-400/10 border-zinc-400/20";
}

export function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  const intervals: [number, string][] = [
    [31536000, "year"], [2592000, "month"], [604800, "week"],
    [86400, "day"], [3600, "hour"], [60, "minute"],
  ];
  for (const [secs, label] of intervals) {
    const count = Math.floor(seconds / secs);
    if (count >= 1) return `${count} ${label}${count > 1 ? "s" : ""} ago`;
  }
  return "just now";
}

export function ratingStars(rating: number): string[] {
  const stars: string[] = [];
  for (let i = 1; i <= 5; i++) {
    if (i <= Math.floor(rating)) stars.push("full");
    else if (i - 0.5 <= rating) stars.push("half");
    else stars.push("empty");
  }
  return stars;
}
