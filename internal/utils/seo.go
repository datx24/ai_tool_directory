package utils

import (
	"encoding/json"
	"fmt"
)

// SEO helper for generating meta tags and JSON-LD structured data.

type SeoMeta struct {
	Title       string
	Description string
	Canonical   string
	NoIndex     bool
	OG          OGMeta
	Twitter     TwitterMeta
}

type OGMeta struct {
	Title       string
	Description string
	URL         string
	Image       string
	Type        string
	SiteName    string
}

type TwitterMeta struct {
	Card        string
	Title       string
	Description string
	Image       string
}

// SeoHelper generates SEO metadata.
type SeoHelper struct {
	SiteURL  string
	SiteName string
}

func NewSeoHelper(siteURL, siteName string) *SeoHelper {
	return &SeoHelper{SiteURL: siteURL, SiteName: siteName}
}

// Meta generates meta tags for a page.
func (h *SeoHelper) Meta(title, description, canonical string, noindex bool, ogImage, ogType string) SeoMeta {
	fullTitle := h.SiteName
	if title != "" { fullTitle = title + " | " + h.SiteName }
	fullCanonical := h.SiteURL
	if canonical != "" { fullCanonical = h.SiteURL + canonical }
	if description == "" { description = "Find the best AI tools for your workflow." }
	if ogImage == "" { ogImage = h.SiteURL + "/images/og-default.png" }
	if ogType == "" { ogType = "website" }

	return SeoMeta{
		Title: fullTitle, Description: description, Canonical: fullCanonical, NoIndex: noindex,
		OG: OGMeta{Title: fullTitle, Description: description, URL: fullCanonical, Image: ogImage, Type: ogType, SiteName: h.SiteName},
		Twitter: TwitterMeta{Card: "summary_large_image", Title: fullTitle, Description: description, Image: ogImage},
	}
}

// ToJSON converts any struct to JSON string for JSON-LD.
func ToJSON(v interface{}) string {
	b, err := json.Marshal(v)
	if err != nil { return "{}" }
	return string(b)
}

// WebsiteSchema returns JSON-LD for the website.
func (h *SeoHelper) WebsiteSchema() map[string]interface{} {
	return map[string]interface{}{
		"@context": "https://schema.org", "@type": "WebSite",
		"name": h.SiteName, "url": h.SiteURL,
		"potentialAction": map[string]interface{}{
			"@type": "SearchAction",
			"target": map[string]interface{}{
				"@type": "EntryPoint",
				"urlTemplate": fmt.Sprintf("%s/search?q={search_term_string}", h.SiteURL),
			},
			"query-input": "required name=search_term_string",
		},
	}
}

// BreadcrumbSchema generates breadcrumb JSON-LD.
func (h *SeoHelper) BreadcrumbSchema(items []BreadcrumbItem) map[string]interface{} {
	list := make([]map[string]interface{}, len(items))
	for i, item := range items {
		entry := map[string]interface{}{"@type": "ListItem", "position": i + 1, "name": item.Name}
		if item.URL != "" { entry["item"] = h.SiteURL + item.URL }
		list[i] = entry
	}
	return map[string]interface{}{
		"@context": "https://schema.org", "@type": "BreadcrumbList",
		"itemListElement": list,
	}
}

type BreadcrumbItem struct {
	Name string
	URL  string
}
