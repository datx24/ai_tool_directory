import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aitools.directory";
const API_BASE = process.env.API_BASE_URL || "http://localhost:8080";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: new Date(), changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/tools`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/categories`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/compare`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/blog`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
  ];

  try {
    const [toolsRes, catsRes, compsRes, blogRes] = await Promise.all([
      fetch(`${API_BASE}/api/v1/tools?limit=1000`).then(r => r.json()).catch(() => ({ tools: [] })),
      fetch(`${API_BASE}/api/v1/categories`).then(r => r.json()).catch(() => ({ categories: [] })),
      fetch(`${API_BASE}/api/v1/comparisons`).then(r => r.json()).catch(() => ({ comparisons: [] })),
      fetch(`${API_BASE}/api/v1/blog?limit=1000`).then(r => r.json()).catch(() => ({ posts: [] })),
    ]);

    for (const t of toolsRes.tools || []) {
      entries.push({ url: `${SITE_URL}/tools/${t.slug}`, lastModified: t.updatedAt, changeFrequency: "weekly", priority: 0.8 });
    }
    for (const c of catsRes.categories || []) {
      entries.push({ url: `${SITE_URL}/categories/${c.slug}`, lastModified: c.updatedAt, changeFrequency: "weekly", priority: 0.7 });
    }
    for (const c of compsRes.comparisons || []) {
      entries.push({ url: `${SITE_URL}/compare/${c.slug}`, lastModified: c.updatedAt, changeFrequency: "weekly", priority: 0.7 });
    }
    for (const p of blogRes.posts || []) {
      entries.push({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly", priority: 0.7 });
    }
  } catch { /* fallback to static entries only */ }

  return entries;
}
