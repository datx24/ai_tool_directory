// Crawler pipeline types
export interface CrawlJob {
  id: string;
  sourceType: string;
  sourceUrl: string;
  status: "queued" | "running" | "succeeded" | "failed";
  startedAt: string | null;
  finishedAt: string | null;
  errorMessage: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  creator?: { id: string; name: string; email: string };
  snapshots?: CrawlSnapshot[];
}

export interface CrawlSnapshot {
  id: string;
  crawlJobId: string;
  sourceUrl: string;
  rawTitle: string | null;
  rawDescription: string | null;
  rawMetadata: string | null;
  httpStatus: number;
  fetchedAt: string;
  contentHash: string;
}

export interface PendingTool {
  id: string;
  crawlJobId: string | null;
  sourceUrl: string;
  detectedName: string;
  detectedSlug: string;
  detectedTagline: string | null;
  detectedDescription: string | null;
  detectedWebsiteUrl: string | null;
  detectedLogoUrl: string | null;
  detectedPricingType: string | null;
  detectedStartingPrice: number | null;
  detectedCategories: string[];
  detectedFeatures: string[];
  detectedPros: string[];
  detectedCons: string[];
  detectedUseCases: string[];
  detectedFaq: string | null;
  confidenceScore: number;
  duplicateCandidateToolId: string | null;
  status: "pending_review" | "approved" | "rejected" | "needs_edit";
  reviewerNotes: string | null;
  createdAt: string;
  updatedAt: string;
  duplicateCandidate?: { id: string; name: string; slug: string } | null;
}
