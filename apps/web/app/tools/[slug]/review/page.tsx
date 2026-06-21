"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StarRating } from "@/components/ui/StarRating";

export default function ReviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [pros, setPros] = useState("");
  const [cons, setCons] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [slug, setSlug] = useState("");

  // Resolve params
  if (!slug) {
    params.then(p => setSlug(p.slug));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolSlug: slug,
          rating,
          title,
          content,
          pros: pros.split("\n").filter(Boolean),
          cons: cons.split("\n").filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to submit review");
        if (res.status === 401) router.push("/login");
        return;
      }
      setSuccess(true);
    } catch { setError("Network error"); }
    finally { setLoading(false); }
  }

  if (success) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-4">
        <div className="glass p-8 text-center max-w-md">
          <span className="text-4xl">✅</span>
          <h2 className="mt-4 text-xl font-bold text-white">Review Submitted!</h2>
          <p className="mt-2 text-zinc-500">Your review is pending approval. Thank you for your feedback!</p>
          <button onClick={() => router.push(`/tools/${slug}`)} className="mt-6 rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-hover transition-colors">
            Back to Tool
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold text-white">Write a Review</h1>
      <p className="mt-2 text-zinc-500">Share your experience to help others.</p>

      {error && <p className="mt-4 rounded-lg bg-red-400/10 border border-red-400/20 px-4 py-2 text-sm text-red-400">{error}</p>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        {/* Rating */}
        <div>
          <label className="block text-sm font-medium text-zinc-400 mb-2">Rating</label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className={`text-2xl transition-colors ${star <= rating ? "text-amber-400" : "text-zinc-600"} hover:text-amber-300`}
                aria-label={`Rate ${star} stars`}
              >
                ★
              </button>
            ))}
            <span className="ml-2 text-sm text-zinc-500">{rating}/5</span>
          </div>
        </div>

        <div>
          <label htmlFor="review-title" className="block text-sm font-medium text-zinc-400 mb-1">Title</label>
          <input id="review-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} required
            className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white placeholder:text-zinc-600 outline-none focus:border-primary"
            placeholder="Summarize your experience" />
        </div>

        <div>
          <label htmlFor="review-content" className="block text-sm font-medium text-zinc-400 mb-1">Review</label>
          <textarea id="review-content" value={content} onChange={(e) => setContent(e.target.value)} required rows={5}
            className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white placeholder:text-zinc-600 outline-none focus:border-primary resize-none"
            placeholder="Tell us about your experience with this tool..." />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="review-pros" className="block text-sm font-medium text-zinc-400 mb-1">Pros (one per line)</label>
            <textarea id="review-pros" value={pros} onChange={(e) => setPros(e.target.value)} rows={3}
              className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white placeholder:text-zinc-600 outline-none focus:border-primary resize-none"
              placeholder="Great UI&#10;Fast performance&#10;Good pricing" />
          </div>
          <div>
            <label htmlFor="review-cons" className="block text-sm font-medium text-zinc-400 mb-1">Cons (one per line)</label>
            <textarea id="review-cons" value={cons} onChange={(e) => setCons(e.target.value)} rows={3}
              className="w-full rounded-xl border border-border bg-surface-3 px-4 py-3 text-white placeholder:text-zinc-600 outline-none focus:border-primary resize-none"
              placeholder="Limited integrations&#10;Steep learning curve" />
          </div>
        </div>

        <button type="submit" disabled={loading}
          className="w-full rounded-xl bg-primary py-3 font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-50">
          {loading ? "Submitting..." : "Submit Review"}
        </button>
      </form>
    </div>
  );
}
