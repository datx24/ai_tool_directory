const API_BASE = process.env.API_BASE_URL || "http://localhost:8080";

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function fetchAPI<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}/api/v1${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    next: { revalidate: options?.next?.revalidate ?? 3600 },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new ApiError(body.error || "API Error", res.status);
  }
  return res.json();
}

// ─── Public API ──────────────────────────────────────

import type {
  HomeData, ToolsListData, ToolDetailData,
  CategoryDetailData, ComparisonDetailData,
  BlogListData, BlogDetailData, SearchData,
  Category, Comparison,
} from "./types";

export async function getHomeData(): Promise<HomeData> {
  return fetchAPI<HomeData>("/home");
}

export async function getTools(params?: Record<string, string>): Promise<ToolsListData> {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  return fetchAPI<ToolsListData>(`/tools${qs}`);
}

export async function getToolBySlug(slug: string): Promise<ToolDetailData> {
  return fetchAPI<ToolDetailData>(`/tools/${slug}`, { next: { revalidate: 1800 } });
}

export async function getCategories(): Promise<{ categories: Category[] }> {
  return fetchAPI<{ categories: Category[] }>("/categories");
}

export async function getCategoryBySlug(slug: string, params?: Record<string, string>): Promise<CategoryDetailData> {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  return fetchAPI<CategoryDetailData>(`/categories/${slug}${qs}`);
}

export async function getComparisons(): Promise<{ comparisons: Comparison[] }> {
  return fetchAPI<{ comparisons: Comparison[] }>("/comparisons");
}

export async function getComparisonBySlug(slug: string): Promise<ComparisonDetailData> {
  return fetchAPI<ComparisonDetailData>(`/comparisons/${slug}`);
}

export async function getBlogPosts(params?: Record<string, string>): Promise<BlogListData> {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  return fetchAPI<BlogListData>(`/blog${qs}`);
}

export async function getBlogPostBySlug(slug: string): Promise<BlogDetailData> {
  return fetchAPI<BlogDetailData>(`/blog/${slug}`, { next: { revalidate: 1800 } });
}

export async function search(q: string): Promise<SearchData> {
  return fetchAPI<SearchData>(`/search?q=${encodeURIComponent(q)}`, { cache: "no-store" });
}

// ─── Auth (client-side) ──────────────────────────────

export async function login(email: string, password: string) {
  return fetchAPI<{ user: import("./types").SessionUser }>("/auth/login", {
    method: "POST", body: JSON.stringify({ email, password }), cache: "no-store",
  });
}

export async function register(name: string, email: string, password: string) {
  return fetchAPI<{ user: import("./types").SessionUser }>("/auth/register", {
    method: "POST", body: JSON.stringify({ name, email, password }), cache: "no-store",
  });
}

export async function getMe() {
  return fetchAPI<{ user: import("./types").SessionUser }>("/auth/me", { cache: "no-store" });
}

export async function submitReview(data: {
  toolSlug: string; rating: number; title: string; content: string; pros: string[]; cons: string[];
}) {
  return fetchAPI<{ message: string }>("/reviews", {
    method: "POST", body: JSON.stringify(data), cache: "no-store",
  });
}

// ─── Admin API ───────────────────────────────────────

export const adminAPI = {
  dashboard: () => fetchAPI<{ stats: import("./types").DashboardStats }>("/admin/dashboard", { cache: "no-store" }),
  tools: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return fetchAPI<{ tools: import("./types").AiTool[]; total: number }>(`/admin/tools${qs}`, { cache: "no-store" });
  },
  createTool: (data: Record<string, unknown>) =>
    fetchAPI("/admin/tools", { method: "POST", body: JSON.stringify(data), cache: "no-store" }),
  updateTool: (id: string, data: Record<string, unknown>) =>
    fetchAPI(`/admin/tools/${id}`, { method: "PUT", body: JSON.stringify(data), cache: "no-store" }),
  deleteTool: (id: string) =>
    fetchAPI(`/admin/tools/${id}`, { method: "DELETE", cache: "no-store" }),
  categories: () => fetchAPI<{ categories: Category[] }>("/admin/categories", { cache: "no-store" }),
  createCategory: (data: Record<string, unknown>) =>
    fetchAPI("/admin/categories", { method: "POST", body: JSON.stringify(data), cache: "no-store" }),
  updateCategory: (id: string, data: Record<string, unknown>) =>
    fetchAPI(`/admin/categories/${id}`, { method: "PUT", body: JSON.stringify(data), cache: "no-store" }),
  deleteCategory: (id: string) =>
    fetchAPI(`/admin/categories/${id}`, { method: "DELETE", cache: "no-store" }),
  reviews: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return fetchAPI<{ reviews: import("./types").Review[]; total: number }>(`/admin/reviews${qs}`, { cache: "no-store" });
  },
  approveReview: (id: string) =>
    fetchAPI(`/admin/reviews/${id}/approve`, { method: "POST", cache: "no-store" }),
  rejectReview: (id: string) =>
    fetchAPI(`/admin/reviews/${id}/reject`, { method: "POST", cache: "no-store" }),
  deleteReview: (id: string) =>
    fetchAPI(`/admin/reviews/${id}`, { method: "DELETE", cache: "no-store" }),
  analytics: () =>
    fetchAPI<{ toolStats: import("./types").AiTool[]; searches: import("./types").SearchQuery[] }>("/admin/analytics", { cache: "no-store" }),
};

export { ApiError };
