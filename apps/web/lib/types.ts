// ─── Core Types ──────────────────────────────────────

export interface AiTool {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  fullDescription: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
  affiliateUrl: string | null;
  pricingType: PricingType;
  startingPrice: number | null;
  currency: string;
  billingCycle: string | null;
  categoryId: string;
  tags: string[];
  pros: string[];
  cons: string[];
  useCases: string[];
  ratingAverage: number;
  ratingCount: number;
  viewCount: number;
  clickCount: number;
  isFeatured: boolean;
  isSponsored: boolean;
  status: ToolStatus;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  createdAt: string;
  updatedAt: string;
  category?: Category;
  pricingPlans?: PricingPlan[];
  reviews?: Review[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  sortOrder: number;
  toolCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PricingPlan {
  id: string;
  toolId: string;
  name: string;
  price: number;
  currency: string;
  billingCycle: string | null;
  features: string[];
  limitations: string[];
  isPopular: boolean;
}

export interface Review {
  id: string;
  toolId: string;
  userId: string;
  rating: number;
  title: string;
  content: string;
  pros: string[];
  cons: string[];
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
  tool?: AiTool;
  user?: User;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
}

export interface Comparison {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  conclusion: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  status: ToolStatus;
  createdAt: string;
  updatedAt: string;
  tools?: ComparisonTool[];
}

export interface ComparisonTool {
  id: string;
  comparisonId: string;
  toolId: string;
  sortOrder: number;
  tool: AiTool;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  authorId: string;
  status: ToolStatus;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  author?: User;
  htmlContent?: string;
}

export interface AdBanner {
  id: string;
  title: string;
  imageUrl: string | null;
  targetUrl: string;
  placement: AdPlacement;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
}

export interface SearchQuery {
  id: string;
  query: string;
  results: number;
  createdAt: string;
}

// ─── Enums ───────────────────────────────────────────

export type PricingType = "FREE" | "FREEMIUM" | "PAID" | "FREE_TRIAL";
export type ToolStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";
export type Role = "USER" | "EDITOR" | "ADMIN";
export type AdPlacement = "HOMEPAGE_TOP" | "SIDEBAR" | "TOOL_DETAIL" | "CATEGORY_PAGE" | "BLOG_POST";

// ─── API Response Types ──────────────────────────────

export interface Pagination {
  currentPage: number;
  perPage: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
  nextPage: number;
  prevPage: number;
}

export interface HomeData {
  categories: Category[];
  featuredTools: AiTool[];
  latestTools: AiTool[];
  comparisons: Comparison[];
  latestReviews: Review[];
  latestPosts: BlogPost[];
  heroAds: AdBanner[];
}

export interface ToolsListData {
  tools: AiTool[];
  categories: Category[];
  pagination: Pagination;
  total: number;
}

export interface ToolDetailData {
  tool: AiTool;
  alternatives: AiTool[];
}

export interface CategoryDetailData {
  category: Category;
  tools: AiTool[];
  pagination: Pagination;
  total: number;
}

export interface ComparisonDetailData {
  comparison: Comparison;
  tools: AiTool[];
}

export interface BlogListData {
  posts: BlogPost[];
  pagination: Pagination;
  total: number;
}

export interface BlogDetailData {
  post: BlogPost;
  relatedPosts: BlogPost[];
}

export interface SearchData {
  q: string;
  tools: AiTool[];
  posts: BlogPost[];
  totalTools: number;
  totalPosts: number;
}

export interface DashboardStats {
  totalTools: number;
  pendingReviews: number;
  totalClicks: number;
  activeAds: number;
  topByClicks: AiTool[];
  topByViews: AiTool[];
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
}
