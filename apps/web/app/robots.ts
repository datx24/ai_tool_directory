import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://aitools.directory";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/admin", "/login", "/register", "/search", "/api"] },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
