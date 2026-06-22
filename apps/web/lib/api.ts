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
  Category, Comparison, AiTool, PricingType,
  BlogPost, User,
} from "./types";

export async function getHomeData(): Promise<HomeData> {
  return fetchAPI<HomeData>("/home");
}

// ─── Mock Data (used when backend is empty or unreachable) ─────
const MOCK_CATEGORIES: Category[] = [
  { id: "cat-1", name: "AI Writing", slug: "ai-writing", description: "AI tools for writing and content", icon: "✍️", metaTitle: null, metaDescription: null, sortOrder: 1, toolCount: 3, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z" },
  { id: "cat-2", name: "AI Image", slug: "ai-image", description: "AI image generation and editing", icon: "🎨", metaTitle: null, metaDescription: null, sortOrder: 2, toolCount: 2, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z" },
  { id: "cat-3", name: "AI Coding", slug: "ai-coding", description: "AI coding assistants and dev tools", icon: "💻", metaTitle: null, metaDescription: null, sortOrder: 3, toolCount: 2, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z" },
  { id: "cat-4", name: "AI Chatbot", slug: "ai-chatbot", description: "Conversational AI and chatbots", icon: "🤖", metaTitle: null, metaDescription: null, sortOrder: 4, toolCount: 2, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z" },
  { id: "cat-5", name: "AI Video", slug: "ai-video", description: "AI video generation and editing", icon: "🎬", metaTitle: null, metaDescription: null, sortOrder: 5, toolCount: 1, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z" },
  { id: "cat-6", name: "AI Audio", slug: "ai-audio", description: "AI voice and audio tools", icon: "🎵", metaTitle: null, metaDescription: null, sortOrder: 6, toolCount: 1, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z" },
  { id: "cat-7", name: "AI Research", slug: "ai-research", description: "AI research and analysis tools", icon: "🔬", metaTitle: null, metaDescription: null, sortOrder: 7, toolCount: 1, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z" },
];

function makeMockTool(id: string, name: string, slug: string, desc: string, cat: Category, pricing: PricingType, price: number | null, rating: number, ratingCount: number, views: number, featured: boolean, tags: string[]): AiTool {
  return {
    id, name, slug, shortDescription: desc, fullDescription: `${desc} This is a detailed description for ${name}.`,
    logoUrl: null, websiteUrl: `https://${slug}.example.com`, affiliateUrl: null,
    pricingType: pricing, startingPrice: price, currency: "USD", billingCycle: price ? "month" : null,
    categoryId: cat.id, tags, pros: ["Easy to use", "Powerful features", "Great support"], cons: ["Could be expensive"],
    useCases: ["Content creation", "Productivity"], ratingAverage: rating, ratingCount, viewCount: views, clickCount: Math.floor(views * 0.2),
    isFeatured: featured, isSponsored: false, status: "PUBLISHED",
    metaTitle: null, metaDescription: null, canonicalUrl: null,
    createdAt: "2024-01-15T00:00:00Z", updatedAt: "2024-06-01T00:00:00Z", category: cat,
  };
}

const MOCK_TOOLS: AiTool[] = [
  makeMockTool("t1", "ChatGPT", "chatgpt", "Advanced AI chatbot by OpenAI for conversations, writing, coding, and analysis", MOCK_CATEGORIES[3], "FREEMIUM", 20, 4.7, 1250, 58000, true, ["chatbot", "gpt-4", "openai"]),
  makeMockTool("t2", "Midjourney", "midjourney", "AI art generator creating stunning images from text prompts", MOCK_CATEGORIES[1], "PAID", 10, 4.8, 890, 42000, true, ["image-generation", "art", "creative"]),
  makeMockTool("t3", "GitHub Copilot", "github-copilot", "AI pair programmer that suggests code completions in your IDE", MOCK_CATEGORIES[2], "PAID", 10, 4.5, 720, 35000, true, ["coding", "ide", "github"]),
  makeMockTool("t4", "Claude", "claude", "Anthropic's AI assistant known for safety, helpfulness, and long context", MOCK_CATEGORIES[3], "FREEMIUM", 20, 4.6, 580, 33000, true, ["chatbot", "anthropic", "reasoning"]),
  makeMockTool("t5", "DALL-E 3", "dall-e-3", "OpenAI's latest image generation model with improved accuracy", MOCK_CATEGORIES[1], "FREEMIUM", 20, 4.6, 650, 31000, false, ["image-generation", "openai"]),
  makeMockTool("t6", "Jasper AI", "jasper-ai", "AI content platform for marketing teams to create on-brand content", MOCK_CATEGORIES[0], "PAID", 49, 4.3, 560, 28000, false, ["writing", "marketing", "content"]),
  makeMockTool("t7", "Cursor", "cursor", "AI-first code editor built for pair programming with AI", MOCK_CATEGORIES[2], "FREEMIUM", 20, 4.7, 340, 20000, true, ["coding", "editor", "ide"]),
  makeMockTool("t8", "Perplexity AI", "perplexity-ai", "AI-powered search engine providing cited, conversational answers", MOCK_CATEGORIES[6], "FREEMIUM", 20, 4.4, 510, 27000, false, ["search", "research", "citations"]),
  makeMockTool("t9", "ElevenLabs", "elevenlabs", "AI voice synthesis for realistic text-to-speech and voice cloning", MOCK_CATEGORIES[5], "FREEMIUM", 5, 4.5, 420, 25000, false, ["voice", "text-to-speech", "audio"]),
  makeMockTool("t10", "Runway ML", "runway-ml", "AI-powered creative suite for video generation and visual effects", MOCK_CATEGORIES[4], "FREEMIUM", 12, 4.4, 430, 22000, true, ["video", "generation", "creative"]),
  makeMockTool("t11", "Notion AI", "notion-ai", "AI writing assistant built into Notion for notes and docs", MOCK_CATEGORIES[0], "FREEMIUM", 10, 4.2, 380, 19000, false, ["productivity", "writing", "notes"]),
  makeMockTool("t12", "Grammarly", "grammarly", "AI-powered writing assistant for grammar and style improvement", MOCK_CATEGORIES[0], "FREEMIUM", 12, 4.4, 900, 45000, false, ["writing", "grammar", "editing"]),
];

function getMockToolsData(params?: Record<string, string>): ToolsListData {
  let filtered = [...MOCK_TOOLS];
  if (params?.category) {
    filtered = filtered.filter(t => t.category?.slug === params.category);
  }
  if (params?.pricing_type) {
    filtered = filtered.filter(t => t.pricingType === params.pricing_type);
  }
  if (params?.q) {
    const q = params.q.toLowerCase();
    filtered = filtered.filter(t => t.name.toLowerCase().includes(q) || t.shortDescription?.toLowerCase().includes(q));
  }
  // Sort
  const sort = params?.sort || "popular";
  if (sort === "newest") filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  else if (sort === "rating") filtered.sort((a, b) => b.ratingAverage - a.ratingAverage);
  else if (sort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));
  else filtered.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || b.viewCount - a.viewCount);

  return {
    tools: filtered,
    categories: MOCK_CATEGORIES,
    pagination: { currentPage: 1, perPage: 12, total: filtered.length, totalPages: 1, hasNext: false, hasPrev: false, nextPage: 1, prevPage: 1 },
    total: filtered.length,
  };
}

export async function getTools(params?: Record<string, string>): Promise<ToolsListData> {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  try {
    const data = await fetchAPI<ToolsListData>(`/tools${qs}`);
    // If backend returns real data, use it
    if (data.tools && data.tools.length > 0) {
      return data;
    }
    // Backend returned empty — use mock data
    console.warn("Backend returned empty tools, using mock data");
    return getMockToolsData(params);
  } catch (error) {
    console.warn("Backend unreachable, using mock data");
    return getMockToolsData(params);
  }
}

export async function getToolBySlug(slug: string): Promise<ToolDetailData> {
  return fetchAPI<ToolDetailData>(`/tools/${slug}`, { next: { revalidate: 1800 } });
}

export async function getCategories(): Promise<{ categories: Category[] }> {
  try {
    const data = await fetchAPI<{ categories: Category[] }>("/categories");
    if (data.categories && data.categories.length > 0) return data;
    console.warn("Backend returned empty categories, using mock data");
    return { categories: MOCK_CATEGORIES };
  } catch {
    console.warn("Backend unreachable for categories, using mock data");
    return { categories: MOCK_CATEGORIES };
  }
}

export async function getCategoryBySlug(slug: string, params?: Record<string, string>): Promise<CategoryDetailData> {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  try {
    return await fetchAPI<CategoryDetailData>(`/categories/${slug}${qs}`);
  } catch {
    console.warn("Backend unreachable for category detail, using mock data");
    const cat = MOCK_CATEGORIES.find(c => c.slug === slug) || MOCK_CATEGORIES[0];
    const catTools = MOCK_TOOLS.filter(t => t.category?.slug === slug);
    return {
      category: cat,
      tools: catTools,
      pagination: { currentPage: 1, perPage: 12, total: catTools.length, totalPages: 1, hasNext: false, hasPrev: false, nextPage: 1, prevPage: 1 },
      total: catTools.length,
    };
  }
}

// ─── Mock Comparisons ─────────────────────────────────
const MOCK_COMPARISONS: Comparison[] = [
  {
    id: "cmp-1", slug: "chatgpt-vs-claude", title: "ChatGPT vs Claude: Which AI Chatbot is Better?",
    description: "A comprehensive comparison of OpenAI's ChatGPT and Anthropic's Claude, covering features, pricing, context windows, and use cases.",
    conclusion: "Both are excellent AI chatbots. ChatGPT excels in plugin ecosystem while Claude leads in long-context tasks.",
    metaTitle: null, metaDescription: null, status: "PUBLISHED",
    createdAt: "2024-03-01T00:00:00Z", updatedAt: "2024-06-01T00:00:00Z",
    tools: [
      { id: "ct-1", comparisonId: "cmp-1", toolId: "t1", sortOrder: 1, tool: MOCK_TOOLS[0] },
      { id: "ct-2", comparisonId: "cmp-1", toolId: "t4", sortOrder: 2, tool: MOCK_TOOLS[3] },
    ],
  },
  {
    id: "cmp-2", slug: "midjourney-vs-dall-e", title: "Midjourney vs DALL-E 3: AI Image Generation Showdown",
    description: "Compare the two leading AI image generators. Which creates better art, has more features, and offers better value?",
    conclusion: "Midjourney produces more artistic results, while DALL-E 3 has better prompt understanding and text rendering.",
    metaTitle: null, metaDescription: null, status: "PUBLISHED",
    createdAt: "2024-02-15T00:00:00Z", updatedAt: "2024-05-20T00:00:00Z",
    tools: [
      { id: "ct-3", comparisonId: "cmp-2", toolId: "t2", sortOrder: 1, tool: MOCK_TOOLS[1] },
      { id: "ct-4", comparisonId: "cmp-2", toolId: "t5", sortOrder: 2, tool: MOCK_TOOLS[4] },
    ],
  },
  {
    id: "cmp-3", slug: "github-copilot-vs-cursor", title: "GitHub Copilot vs Cursor: Best AI Code Editor",
    description: "Which AI coding assistant boosts developer productivity more? We compare features, IDE integration, and AI capabilities.",
    conclusion: "Copilot integrates into existing IDEs while Cursor offers a dedicated AI-first editing experience.",
    metaTitle: null, metaDescription: null, status: "PUBLISHED",
    createdAt: "2024-04-10T00:00:00Z", updatedAt: "2024-06-05T00:00:00Z",
    tools: [
      { id: "ct-5", comparisonId: "cmp-3", toolId: "t3", sortOrder: 1, tool: MOCK_TOOLS[2] },
      { id: "ct-6", comparisonId: "cmp-3", toolId: "t7", sortOrder: 2, tool: MOCK_TOOLS[6] },
    ],
  },
  {
    id: "cmp-4", slug: "jasper-vs-grammarly", title: "Jasper AI vs Grammarly: AI Writing Tools Compared",
    description: "Two powerful AI writing tools with different strengths. Jasper for content creation, Grammarly for editing and polishing.",
    conclusion: "Choose Jasper for generating new content at scale, and Grammarly for improving existing writing quality.",
    metaTitle: null, metaDescription: null, status: "PUBLISHED",
    createdAt: "2024-01-20T00:00:00Z", updatedAt: "2024-05-15T00:00:00Z",
    tools: [
      { id: "ct-7", comparisonId: "cmp-4", toolId: "t6", sortOrder: 1, tool: MOCK_TOOLS[5] },
      { id: "ct-8", comparisonId: "cmp-4", toolId: "t12", sortOrder: 2, tool: MOCK_TOOLS[11] },
    ],
  },
];

export async function getComparisons(): Promise<{ comparisons: Comparison[] }> {
  try {
    const data = await fetchAPI<{ comparisons: Comparison[] }>("/comparisons");
    if (data.comparisons && data.comparisons.length > 0) return data;
    console.warn("Backend returned empty comparisons, using mock data");
    return { comparisons: MOCK_COMPARISONS };
  } catch {
    console.warn("Backend unreachable for comparisons, using mock data");
    return { comparisons: MOCK_COMPARISONS };
  }
}

export async function getComparisonBySlug(slug: string): Promise<ComparisonDetailData> {
  try {
    return await fetchAPI<ComparisonDetailData>(`/comparisons/${slug}`);
  } catch {
    console.warn("Backend unreachable for comparison detail, using mock data");
    const comp = MOCK_COMPARISONS.find(c => c.slug === slug) || MOCK_COMPARISONS[0];
    const tools = comp.tools?.map(ct => ct.tool) || [];
    return { comparison: comp, tools };
  }
}

// ─── Mock Blog Posts ──────────────────────────────────


const MOCK_AUTHOR: User = {
  id: "author-1", name: "AI Tools Team", email: "team@aitools.dev", role: "ADMIN", avatarUrl: null,
};

const MOCK_BLOG_POSTS: BlogPost[] = [
  {
    id: "post-1", title: "Top 10 AI Tools You Need in 2024", slug: "top-10-ai-tools-2024",
    excerpt: "Discover the most powerful AI tools that are transforming how we work, create, and innovate in 2024.",
    content: "# Top 10 AI Tools You Need in 2024\n\nArtificial intelligence has revolutionized the way we work. Here are the top 10 AI tools that you absolutely need to try this year.\n\n## 1. ChatGPT\nOpenAI's flagship chatbot continues to dominate with GPT-4's incredible reasoning capabilities.\n\n## 2. Midjourney\nThe gold standard for AI-generated art and imagery.\n\n## 3. GitHub Copilot\nYour AI pair programmer that understands context and suggests entire functions.\n\n## 4. Claude\nAnthropic's safety-focused AI assistant with an impressive 200K context window.\n\n## 5. Cursor\nThe AI-first code editor that's changing how developers write code.\n\n## 6. DALL-E 3\nOpenAI's image generator with unmatched prompt understanding.\n\n## 7. Perplexity AI\nAI-powered search with real citations and sources.\n\n## 8. ElevenLabs\nThe most realistic AI voice synthesis platform.\n\n## 9. Runway ML\nProfessional-quality AI video generation.\n\n## 10. Notion AI\nAI seamlessly integrated into your workspace.",
    coverImage: null, authorId: "author-1", status: "PUBLISHED",
    metaTitle: null, metaDescription: null, canonicalUrl: null,
    publishedAt: "2024-06-15T10:00:00Z", createdAt: "2024-06-15T10:00:00Z", updatedAt: "2024-06-15T10:00:00Z",
    author: MOCK_AUTHOR,
  },
  {
    id: "post-2", title: "ChatGPT vs Claude: The Ultimate AI Chatbot Comparison", slug: "chatgpt-vs-claude-comparison",
    excerpt: "An in-depth comparison of the two most popular AI chatbots. Which one should you choose for your workflow?",
    content: "# ChatGPT vs Claude: The Ultimate Comparison\n\n## Overview\nBoth ChatGPT and Claude are leading AI assistants, but they have distinct strengths.\n\n## Context Window\n- **ChatGPT**: 128K tokens\n- **Claude**: 200K tokens\n\nClaude's larger context window makes it ideal for analyzing long documents.\n\n## Reasoning\nBoth models excel at complex reasoning, but ChatGPT tends to be more creative while Claude is more precise.\n\n## Safety\nClaude was built with Constitutional AI, making it more cautious in sensitive topics.\n\n## Pricing\nBoth offer free tiers with $20/month premium plans.\n\n## Verdict\nChoose ChatGPT for its plugin ecosystem and creative tasks. Choose Claude for document analysis and safety-critical applications.",
    coverImage: null, authorId: "author-1", status: "PUBLISHED",
    metaTitle: null, metaDescription: null, canonicalUrl: null,
    publishedAt: "2024-06-10T09:00:00Z", createdAt: "2024-06-10T09:00:00Z", updatedAt: "2024-06-10T09:00:00Z",
    author: MOCK_AUTHOR,
  },
  {
    id: "post-3", title: "How AI is Transforming Content Creation in 2024", slug: "ai-transforming-content-creation",
    excerpt: "From writing blog posts to generating videos, AI tools are revolutionizing how content is created and distributed.",
    content: "# How AI is Transforming Content Creation\n\n## The Rise of AI Content Tools\nAI-powered content creation has exploded in 2024. Tools like Jasper, Grammarly, and ChatGPT are enabling creators to produce high-quality content at unprecedented speed.\n\n## Writing\nAI writing assistants can now generate blog posts, social media content, and marketing copy that rivals human-written content.\n\n## Image Generation\nMidjourney and DALL-E 3 have made professional-quality image generation accessible to everyone.\n\n## Video\nRunway ML's Gen-2 model can generate short video clips from text prompts, opening up new possibilities for content creators.\n\n## The Human Touch\nWhile AI tools are incredibly powerful, the most effective content still combines AI efficiency with human creativity and expertise.",
    coverImage: null, authorId: "author-1", status: "PUBLISHED",
    metaTitle: null, metaDescription: null, canonicalUrl: null,
    publishedAt: "2024-06-05T14:30:00Z", createdAt: "2024-06-05T14:30:00Z", updatedAt: "2024-06-05T14:30:00Z",
    author: MOCK_AUTHOR,
  },
  {
    id: "post-4", title: "Best AI Coding Assistants: A Developer's Guide", slug: "best-ai-coding-assistants",
    excerpt: "Explore the top AI coding tools that are making developers more productive than ever before.",
    content: "# Best AI Coding Assistants\n\n## Why AI Coding Assistants?\nDevelopers spend up to 70% of their time reading and understanding code. AI assistants dramatically reduce this overhead.\n\n## GitHub Copilot\nThe pioneer of AI code completion. Works inside VS Code, JetBrains, and Neovim.\n\n## Cursor\nA dedicated AI-first editor with multi-file editing capabilities and inline chat.\n\n## Amazon CodeWhisperer\nFree for individual developers with strong AWS integration.\n\n## Comparison\n| Feature | Copilot | Cursor | CodeWhisperer |\n|---------|---------|--------|---------------|\n| Price | $10/mo | $20/mo | Free |\n| Multi-file | Limited | Yes | No |\n| Chat | Yes | Yes | Yes |\n\n## Conclusion\nFor most developers, GitHub Copilot is the safest choice. For power users who want cutting-edge AI features, Cursor is unbeatable.",
    coverImage: null, authorId: "author-1", status: "PUBLISHED",
    metaTitle: null, metaDescription: null, canonicalUrl: null,
    publishedAt: "2024-05-28T11:00:00Z", createdAt: "2024-05-28T11:00:00Z", updatedAt: "2024-05-28T11:00:00Z",
    author: MOCK_AUTHOR,
  },
  {
    id: "post-5", title: "The Future of AI: Trends to Watch in 2025", slug: "future-of-ai-trends-2025",
    excerpt: "What's next for artificial intelligence? We explore the key trends that will shape AI development in the coming year.",
    content: "# The Future of AI: Trends to Watch\n\n## 1. Multimodal AI\nModels that can process text, images, audio, and video simultaneously will become the norm.\n\n## 2. AI Agents\nAutonomous AI agents that can plan, execute, and iterate on complex tasks.\n\n## 3. Smaller, Faster Models\nEfficient models that run on edge devices without cloud dependency.\n\n## 4. AI Regulation\nGovernments worldwide are implementing AI safety frameworks.\n\n## 5. Personalized AI\nAI assistants that truly understand individual preferences and work styles.\n\n## Conclusion\n2025 will be a transformative year for AI. The tools we use today will evolve dramatically, and entirely new categories of AI applications will emerge.",
    coverImage: null, authorId: "author-1", status: "PUBLISHED",
    metaTitle: null, metaDescription: null, canonicalUrl: null,
    publishedAt: "2024-05-20T08:00:00Z", createdAt: "2024-05-20T08:00:00Z", updatedAt: "2024-05-20T08:00:00Z",
    author: MOCK_AUTHOR,
  },
  {
    id: "post-6", title: "Getting Started with AI Image Generation", slug: "getting-started-ai-image-generation",
    excerpt: "A beginner's guide to creating stunning AI-generated images using Midjourney, DALL-E 3, and Stable Diffusion.",
    content: "# Getting Started with AI Image Generation\n\n## What is AI Image Generation?\nAI image generation uses deep learning models to create images from text descriptions (prompts).\n\n## Popular Tools\n\n### Midjourney\nBest for artistic, stylized images. Operates through Discord.\n\n### DALL-E 3\nBest for accurate prompt following and text rendering. Available through ChatGPT.\n\n### Stable Diffusion\nOpen-source option that runs locally on your computer.\n\n## Prompt Tips\n1. Be specific about what you want\n2. Include style references (photorealistic, watercolor, etc.)\n3. Specify lighting and mood\n4. Use negative prompts to exclude unwanted elements\n\n## Getting Started\nThe easiest way to start is with DALL-E 3 through ChatGPT — just describe what you want in natural language!",
    coverImage: null, authorId: "author-1", status: "PUBLISHED",
    metaTitle: null, metaDescription: null, canonicalUrl: null,
    publishedAt: "2024-05-15T16:00:00Z", createdAt: "2024-05-15T16:00:00Z", updatedAt: "2024-05-15T16:00:00Z",
    author: MOCK_AUTHOR,
  },
];

export async function getBlogPosts(params?: Record<string, string>): Promise<BlogListData> {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  try {
    const data = await fetchAPI<BlogListData>(`/blog${qs}`);
    if (data.posts && data.posts.length > 0) return data;
    console.warn("Backend returned empty blog posts, using mock data");
  } catch {
    console.warn("Backend unreachable for blog, using mock data");
  }
  return {
    posts: MOCK_BLOG_POSTS,
    pagination: { currentPage: 1, perPage: 10, total: MOCK_BLOG_POSTS.length, totalPages: 1, hasNext: false, hasPrev: false, nextPage: 1, prevPage: 1 },
    total: MOCK_BLOG_POSTS.length,
  };
}

export async function getBlogPostBySlug(slug: string): Promise<BlogDetailData> {
  try {
    return await fetchAPI<BlogDetailData>(`/blog/${slug}`, { next: { revalidate: 1800 } });
  } catch {
    console.warn("Backend unreachable for blog detail, using mock data");
    const post = MOCK_BLOG_POSTS.find(p => p.slug === slug) || MOCK_BLOG_POSTS[0];
    const relatedPosts = MOCK_BLOG_POSTS.filter(p => p.id !== post.id).slice(0, 3);
    return { post: { ...post, htmlContent: post.content }, relatedPosts };
  }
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

// ─── Crawler Admin API ───────────────────────────────

import type { CrawlJob, PendingTool, DataSource, ToolUpdate } from "./crawler-types";

export const crawlerAPI = {
  // Crawl Jobs
  getJobs: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return fetchAPI<{ jobs: CrawlJob[]; total: number }>(`/admin/crawl-jobs${qs}`, { cache: "no-store" });
  },
  getJob: (id: string) =>
    fetchAPI<{ job: CrawlJob }>(`/admin/crawl-jobs/${id}`, { cache: "no-store" }),
  createJob: (sourceType: string, sourceUrl: string) =>
    fetchAPI<{ job: CrawlJob; message: string }>("/admin/crawl-jobs", {
      method: "POST", body: JSON.stringify({ sourceType, sourceUrl }), cache: "no-store",
    }),

  // Pending Tools
  getPendingTools: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return fetchAPI<{ pendingTools: PendingTool[]; total: number }>(`/admin/pending-tools${qs}`, { cache: "no-store" });
  },
  getPendingTool: (id: string) =>
    fetchAPI<{ pendingTool: PendingTool }>(`/admin/pending-tools/${id}`, { cache: "no-store" }),
  updatePendingTool: (id: string, data: Record<string, unknown>) =>
    fetchAPI(`/admin/pending-tools/${id}`, { method: "PUT", body: JSON.stringify(data), cache: "no-store" }),
  approvePendingTool: (id: string, categoryId: string, reviewerNotes?: string) =>
    fetchAPI(`/admin/pending-tools/${id}/approve`, {
      method: "POST", body: JSON.stringify({ categoryId, reviewerNotes }), cache: "no-store",
    }),
  rejectPendingTool: (id: string, reason?: string) =>
    fetchAPI(`/admin/pending-tools/${id}/reject`, {
      method: "POST", body: JSON.stringify({ reason }), cache: "no-store",
    }),

  // Importers
  importProductHunt: (topics?: string[]) =>
    fetchAPI<{ job: CrawlJob; message: string }>("/admin/import/producthunt", {
      method: "POST", body: JSON.stringify({ topics }), cache: "no-store",
    }),
  importGitHub: (topics?: string[], minStars?: number) =>
    fetchAPI<{ job: CrawlJob; message: string }>("/admin/import/github", {
      method: "POST", body: JSON.stringify({ topics, minStars }), cache: "no-store",
    }),
  importCSV: (formData: FormData) =>
    fetch(`${API_BASE}/api/v1/admin/import/csv`, { method: "POST", body: formData }).then(r => r.json()),
  importJSON: (tools: unknown[]) =>
    fetchAPI<{ message: string; created: number; skipped: number }>("/admin/import/json", {
      method: "POST", body: JSON.stringify({ tools }), cache: "no-store",
    }),

  // RSS
  fetchRSS: (toolId: string, feedUrl: string) =>
    fetchAPI<{ message: string; newUpdates: number }>("/admin/rss/fetch", {
      method: "POST", body: JSON.stringify({ toolId, feedUrl }), cache: "no-store",
    }),
  fetchAllRSS: () =>
    fetchAPI<{ message: string; newUpdates: number; errors: number }>("/admin/rss/fetch-all", {
      method: "POST", cache: "no-store",
    }),

  // Data Sources
  getDataSources: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return fetchAPI<{ dataSources: DataSource[]; total: number }>(`/admin/data-sources${qs}`, { cache: "no-store" });
  },
  createDataSource: (data: { toolId: string; sourceType: string; sourceUrl: string; notes?: string }) =>
    fetchAPI<{ dataSource: DataSource }>("/admin/data-sources", {
      method: "POST", body: JSON.stringify(data), cache: "no-store",
    }),
  updateDataSource: (id: string, data: Record<string, unknown>) =>
    fetchAPI(`/admin/data-sources/${id}`, { method: "PUT", body: JSON.stringify(data), cache: "no-store" }),
  deleteDataSource: (id: string) =>
    fetchAPI(`/admin/data-sources/${id}`, { method: "DELETE", cache: "no-store" }),

  // Tool Updates
  getToolUpdates: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return fetchAPI<{ updates: ToolUpdate[]; total: number }>(`/admin/tool-updates${qs}`, { cache: "no-store" });
  },
  markUpdateReviewed: (id: string) =>
    fetchAPI(`/admin/tool-updates/${id}/reviewed`, { method: "POST", cache: "no-store" }),
};

export { ApiError };
