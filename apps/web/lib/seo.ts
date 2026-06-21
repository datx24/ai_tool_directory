import type { AiTool, BlogPost, Review } from "./types";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aitools.directory";
const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "AI Tools Directory";

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
  };
}

export function toolSchema(tool: AiTool) {
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: tool.name,
    url: `${SITE_URL}/tools/${tool.slug}`,
    description: tool.shortDescription || "",
    applicationCategory: tool.category?.name || "AI Tool",
    offers: {
      "@type": "Offer",
      price: tool.startingPrice || 0,
      priceCurrency: tool.currency || "USD",
    },
  };
  if (tool.ratingCount > 0) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: tool.ratingAverage,
      reviewCount: tool.ratingCount,
      bestRating: 5,
      worstRating: 1,
    };
  }
  if (tool.logoUrl) schema.image = tool.logoUrl;
  return schema;
}

export function articleSchema(post: BlogPost) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    url: `${SITE_URL}/blog/${post.slug}`,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: { "@type": "Person", name: post.author?.name || "Staff" },
    publisher: { "@type": "Organization", name: SITE_NAME },
    description: post.excerpt || "",
    ...(post.coverImage ? { image: post.coverImage } : {}),
  };
}

export function reviewSchema(review: Review, tool: AiTool) {
  return {
    "@context": "https://schema.org",
    "@type": "Review",
    itemReviewed: { "@type": "SoftwareApplication", name: tool.name },
    author: { "@type": "Person", name: review.user?.name || "Anonymous" },
    reviewRating: { "@type": "Rating", ratingValue: review.rating, bestRating: 5 },
    datePublished: review.createdAt,
    reviewBody: review.content,
  };
}

export function breadcrumbSchema(items: { name: string; url?: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      ...(item.url ? { item: `${SITE_URL}${item.url}` } : {}),
    })),
  };
}

export function faqSchema(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}
