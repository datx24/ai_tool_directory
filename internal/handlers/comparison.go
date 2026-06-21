package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func (h *Handler) ComparisonList(c *gin.Context) {
	comparisons, _ := h.Svc.Comparison.GetPublishedComparisons(20)
	seo := h.SEO.Meta("AI Tool Comparisons", "Compare the best AI tools side by side.", "/compare", false, "", "")
	c.HTML(http.StatusOK, "comparisons.html", gin.H{
		"seo": seo, "comparisons": comparisons,
		"site": h.siteData(), "currentUser": h.currentUser(c),
	})
}

func (h *Handler) ComparisonShow(c *gin.Context) {
	comp, err := h.Svc.Comparison.GetComparisonBySlug(c.Param("slug"))
	if err != nil || comp.Status != "PUBLISHED" {
		c.HTML(http.StatusNotFound, "error.html", gin.H{"Title": "Comparison Not Found", "Message": "This comparison does not exist.", "StatusCode": 404})
		return
	}
	title := comp.Title
	if comp.MetaTitle != nil { title = *comp.MetaTitle }
	desc := ""
	if comp.Description != nil { desc = *comp.Description }
	if comp.MetaDescription != nil { desc = *comp.MetaDescription }
	seo := h.SEO.Meta(title, desc, "/compare/"+comp.Slug, false, "", "")

	// Extract tools from comparison
	tools := make([]interface{}, 0)
	for _, ct := range comp.Tools {
		tools = append(tools, ct.Tool)
	}

	c.HTML(http.StatusOK, "comparison.html", gin.H{
		"seo": seo, "comparison": comp, "tools": tools,
		"site": h.siteData(), "currentUser": h.currentUser(c),
	})
}
