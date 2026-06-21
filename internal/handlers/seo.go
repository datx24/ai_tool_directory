package handlers

import (
	"fmt"
	"net/http"
	"time"

	"github.com/ai-tools-directory/internal/services"
	"github.com/gin-gonic/gin"
)

// Robots serves robots.txt.
func (h *Handler) Robots(c *gin.Context) {
	content := fmt.Sprintf(`User-agent: *
Allow: /
Disallow: /admin
Disallow: /login
Disallow: /register
Disallow: /account
Disallow: /search

Sitemap: %s/sitemap.xml
`, h.Cfg.SiteURL)
	c.Data(http.StatusOK, "text/plain; charset=utf-8", []byte(content))
}

// Sitemap generates sitemap.xml.
func (h *Handler) Sitemap(c *gin.Context) {
	base := h.Cfg.SiteURL
	xml := `<?xml version="1.0" encoding="UTF-8"?>` + "\n"
	xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` + "\n"

	// Static pages
	xml += sitemapURL(base, "/", "1.0", "daily", nil)
	xml += sitemapURL(base, "/tools", "0.9", "daily", nil)
	xml += sitemapURL(base, "/categories", "0.8", "weekly", nil)
	xml += sitemapURL(base, "/compare", "0.8", "weekly", nil)
	xml += sitemapURL(base, "/blog", "0.8", "daily", nil)

	// Tool pages
	toolResult, _ := h.Svc.Tool.GetAllToolsAdmin(services.ToolFilter{Page: 1, Limit: 10000, Status: "PUBLISHED"})
	if toolResult != nil {
		for _, t := range toolResult.Tools {
			updated := t.UpdatedAt
			xml += sitemapURL(base, "/tools/"+t.Slug, "0.8", "weekly", &updated)
		}
	}

	// Category pages
	categories, _ := h.Svc.Category.GetAllCategories()
	for _, cat := range categories {
		updated := cat.UpdatedAt
		xml += sitemapURL(base, "/categories/"+cat.Slug, "0.7", "weekly", &updated)
	}

	// Comparison pages
	comparisons, _ := h.Svc.Comparison.GetPublishedComparisons(10000)
	for _, comp := range comparisons {
		updated := comp.UpdatedAt
		xml += sitemapURL(base, "/compare/"+comp.Slug, "0.7", "weekly", &updated)
	}

	// Blog posts
	posts, _ := h.Svc.Blog.GetLatestPosts(10000)
	for _, p := range posts {
		updated := p.UpdatedAt
		xml += sitemapURL(base, "/blog/"+p.Slug, "0.7", "weekly", &updated)
	}

	xml += "</urlset>"
	c.Data(http.StatusOK, "application/xml; charset=utf-8", []byte(xml))
}

func sitemapURL(base, path, priority, freq string, lastmod *time.Time) string {
	entry := fmt.Sprintf("  <url>\n    <loc>%s%s</loc>\n", base, path)
	if lastmod != nil {
		entry += fmt.Sprintf("    <lastmod>%s</lastmod>\n", lastmod.Format("2006-01-02"))
	}
	entry += fmt.Sprintf("    <changefreq>%s</changefreq>\n    <priority>%s</priority>\n  </url>\n", freq, priority)
	return entry
}
