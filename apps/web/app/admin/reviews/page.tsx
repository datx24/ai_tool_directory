"use client";

import { useEffect, useState } from "react";
import type { Review } from "@/lib/types";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    fetch("/api/admin/reviews").then(r => r.json()).then(d => setReviews(d.reviews || [])).catch(() => {});
  }, []);

  async function handleAction(id: string, action: "approve" | "reject" | "delete") {
    if (action === "delete" && !confirm("Delete review?")) return;
    const method = action === "delete" ? "DELETE" : "POST";
    const url = action === "delete" ? `/api/admin/reviews/${id}` : `/api/admin/reviews/${id}/${action}`;
    await fetch(url, { method });
    if (action === "delete") {
      setReviews(reviews.filter(r => r.id !== id));
    } else {
      setReviews(reviews.map(r => r.id === id ? { ...r, status: action === "approve" ? "APPROVED" : "REJECTED" } : r));
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-white">Moderate Reviews</h1>
      <div className="mt-6 space-y-4">
        {reviews.map((review) => (
          <div key={review.id} className="glass p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-white">{review.user?.name}</span>
                  <span className="text-amber-400 text-sm">{"★".repeat(review.rating)}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    review.status === "APPROVED" ? "bg-emerald-400/10 text-emerald-400" :
                    review.status === "PENDING" ? "bg-amber-400/10 text-amber-400" : "bg-red-400/10 text-red-400"
                  }`}>{review.status}</span>
                </div>
                <p className="mt-1 text-sm text-zinc-500">on {review.tool?.name}</p>
                <h4 className="mt-2 font-medium text-white text-sm">{review.title}</h4>
                <p className="mt-1 text-sm text-zinc-400">{review.content}</p>
              </div>
              <div className="flex gap-2 shrink-0 ml-4">
                {review.status === "PENDING" && (
                  <>
                    <button onClick={() => handleAction(review.id, "approve")} className="rounded-lg bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400 hover:bg-emerald-500/20 transition-colors">
                      Approve
                    </button>
                    <button onClick={() => handleAction(review.id, "reject")} className="rounded-lg bg-red-500/10 px-3 py-1 text-xs text-red-400 hover:bg-red-500/20 transition-colors">
                      Reject
                    </button>
                  </>
                )}
                <button onClick={() => handleAction(review.id, "delete")} className="rounded-lg bg-zinc-500/10 px-3 py-1 text-xs text-zinc-400 hover:bg-zinc-500/20 transition-colors">
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
        {reviews.length === 0 && <p className="py-10 text-center text-zinc-500">No reviews to moderate.</p>}
      </div>
    </div>
  );
}
