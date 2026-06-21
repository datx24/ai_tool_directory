"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { CrawlJob } from "@/lib/crawler-types";

export default function CrawlJobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [job, setJob] = useState<CrawlJob | null>(null);

  useEffect(() => {
    params.then(p => fetch(`/api/admin/crawl-jobs/${p.id}`).then(r => r.json()).then(d => setJob(d.job)));
  }, [params]);

  if (!job) return <div className="text-zinc-500">Loading...</div>;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Crawl Job</h1>
        <Link href="/admin/crawler" className="text-sm text-primary">← Back</Link>
      </div>
      <div className="mt-6 glass p-6 space-y-3">
        <div className="flex justify-between text-sm"><span className="text-zinc-500">URL</span><a href={job.sourceUrl} target="_blank" className="text-primary">{job.sourceUrl}</a></div>
        <div className="flex justify-between text-sm"><span className="text-zinc-500">Type</span><span className="text-white">{job.sourceType}</span></div>
        <div className="flex justify-between text-sm"><span className="text-zinc-500">Status</span><span className="text-white">{job.status}</span></div>
        {job.errorMessage && <div className="text-sm text-red-400 bg-red-400/10 rounded-lg p-3">{job.errorMessage}</div>}
        {job.startedAt && <div className="flex justify-between text-sm"><span className="text-zinc-500">Started</span><span className="text-white">{new Date(job.startedAt).toLocaleString()}</span></div>}
        {job.finishedAt && <div className="flex justify-between text-sm"><span className="text-zinc-500">Finished</span><span className="text-white">{new Date(job.finishedAt).toLocaleString()}</span></div>}
      </div>
      {job.snapshots && job.snapshots.length > 0 && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold text-white mb-4">Snapshots</h2>
          {job.snapshots.map(snap => (
            <div key={snap.id} className="glass p-5 mb-3">
              <div className="flex justify-between text-sm mb-2"><span className="text-zinc-500">HTTP {snap.httpStatus}</span><span className="text-zinc-500">{new Date(snap.fetchedAt).toLocaleString()}</span></div>
              {snap.rawTitle && <p className="text-white font-medium">{snap.rawTitle}</p>}
              {snap.rawDescription && <p className="text-sm text-zinc-400 mt-1">{snap.rawDescription}</p>}
              <p className="text-xs text-zinc-600 mt-2">Hash: {snap.contentHash.slice(0, 16)}...</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
