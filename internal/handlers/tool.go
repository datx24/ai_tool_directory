package handlers

import (
	"net/http"
	"strconv"

	"github.com/ai-tools-directory/internal/services"
	"github.com/ai-tools-directory/internal/utils"
	"github.com/gin-gonic/gin"
)

// ToolIndex renders the tool listing page.
func (h *Handler) ToolIndex(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	filter := services.ToolFilter{
		Page: page, Limit: 12,
		Category: c.Query("category"), PricingType: c.Query("pricing_type"),
		Search: c.Query("q"), Sort: c.DefaultQuery("sort", "popular"),
	}
	if mr := c.Query("min_rating"); mr != "" {
		filter.MinRating, _ = strconv.ParseFloat(mr, 64)
	}

	result, err := h.Svc.Tool.GetTools(filter)
	if err != nil { h.serverError(c, err); return }

	categories, _ := h.Svc.Category.GetAllCategories()
	pagination := utils.Paginate(page, 12, result.Total)
	seo := h.SEO.Meta("Browse All AI Tools", "Explore our comprehensive directory of AI tools.", "/tools", false, "", "")

	c.HTML(http.StatusOK, "tools.html", gin.H{
		"seo": seo, "tools": result.Tools, "categories": categories,
		"pagination": pagination, "filters": gin.H{
			"category": filter.Category, "pricing_type": filter.PricingType,
			"sort": filter.Sort, "q": filter.Search, "min_rating": c.Query("min_rating"),
		},
		"site": h.siteData(), "currentUser": h.currentUser(c),
	})
}

// ToolShow renders the tool detail page.
func (h *Handler) ToolShow(c *gin.Context) {
	tool, err := h.Svc.Tool.GetToolBySlug(c.Param("slug"))
	if err != nil || tool.Status != "PUBLISHED" {
		c.HTML(http.StatusNotFound, "error.html", gin.H{"Title": "Tool Not Found", "Message": "This tool does not exist.", "StatusCode": 404})
		return
	}

	alternatives, _ := h.Svc.Tool.GetAlternatives(tool, 4)
	sidebarAds, _ := h.Svc.Ad.GetActiveAds("TOOL_DETAIL")

	// Track page view (fire and forget)
	go h.Svc.Analytics.LogPageView("tool", tool.ID, c.Request.URL.Path, c.ClientIP())
	go h.Svc.Tool.IncrementViews(tool.ID)

	title := tool.Name + " - AI Tool Review, Pricing & Alternatives"
	if tool.MetaTitle != nil { title = *tool.MetaTitle }
	desc := ""
	if tool.ShortDescription != nil { desc = *tool.ShortDescription }
	if tool.MetaDescription != nil { desc = *tool.MetaDescription }

	seo := h.SEO.Meta(title, desc, "/tools/"+tool.Slug, false, ptrStr(tool.LogoURL), "")

	c.HTML(http.StatusOK, "tool_detail.html", gin.H{
		"seo": seo, "tool": tool, "alternatives": alternatives, "sidebarAds": sidebarAds,
		"site": h.siteData(), "currentUser": h.currentUser(c),
	})
}

// AffiliateRedirect handles affiliate link redirection.
func (h *Handler) AffiliateRedirect(c *gin.Context) {
	tool, err := h.Svc.Tool.GetToolBySlug(c.Param("slug"))
	if err != nil || tool.AffiliateURL == nil {
		redirectURL := "/tools"
		if tool != nil && tool.WebsiteURL != nil { redirectURL = *tool.WebsiteURL }
		c.Redirect(http.StatusFound, redirectURL)
		return
	}

	user := h.currentUser(c)
	var userID *string
	if u, ok := user.(*services.SessionUser); ok && u != nil { userID = &u.ID }

	go h.Svc.Analytics.LogAffiliateClick(tool.ID, userID, c.ClientIP(),
		c.Request.UserAgent(), c.Request.Referer())

	c.Redirect(http.StatusFound, *tool.AffiliateURL)
}

func ptrStr(s *string) string {
	if s == nil { return "" }
	return *s
}

func (h *Handler) serverError(c *gin.Context, err error) {
	msg := "Something went wrong."
	if h.Cfg.Env != "production" { msg = err.Error() }
	c.HTML(http.StatusInternalServerError, "error.html", gin.H{
		"Title": "Error", "Message": msg, "StatusCode": 500,
	})
}
