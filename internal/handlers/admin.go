package handlers

import (
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/ai-tools-directory/internal/middleware"
	"github.com/ai-tools-directory/internal/models"
	"github.com/ai-tools-directory/internal/services"
	"github.com/ai-tools-directory/internal/utils"
	"github.com/gin-gonic/gin"
	"github.com/lib/pq"
)

// ─── Dashboard ───────────────────────────────────────
func (h *Handler) AdminDashboard(c *gin.Context) {
	stats, _ := h.Svc.Analytics.GetDashboardStats()
	c.HTML(http.StatusOK, "admin_dashboard.html", gin.H{"stats": stats, "currentUser": h.currentUser(c)})
}

// ─── Tools CRUD ──────────────────────────────────────
func (h *Handler) AdminToolsList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	result, _ := h.Svc.Tool.GetAllToolsAdmin(services.ToolFilter{
		Page: page, Limit: 20, Status: c.Query("status"), Search: c.Query("search"),
	})
	c.HTML(http.StatusOK, "admin_tools.html", gin.H{
		"tools": result.Tools, "total": result.Total, "page": page,
		"filters": gin.H{"search": c.Query("search"), "status": c.Query("status")},
		"currentUser": h.currentUser(c),
	})
}

func (h *Handler) AdminToolCreate(c *gin.Context) {
	categories, _ := h.Svc.Category.GetAllCategories()
	c.HTML(http.StatusOK, "admin_tool_form.html", gin.H{
		"tool": nil, "categories": categories, "editing": false, "currentUser": h.currentUser(c),
	})
}

func (h *Handler) AdminToolStore(c *gin.Context) {
	tool := parseToolForm(c)
	plans := parsePricingPlansForm(c)
	if err := h.Svc.Tool.CreateTool(tool, plans); err != nil {
		h.serverError(c, err); return
	}
	c.Redirect(http.StatusFound, "/admin/tools")
}

func (h *Handler) AdminToolEdit(c *gin.Context) {
	tool, err := h.Svc.Tool.GetToolByID(c.Param("id"))
	if err != nil { c.Redirect(http.StatusFound, "/admin/tools"); return }
	categories, _ := h.Svc.Category.GetAllCategories()
	c.HTML(http.StatusOK, "admin_tool_form.html", gin.H{
		"tool": tool, "categories": categories, "editing": true, "currentUser": h.currentUser(c),
	})
}

func (h *Handler) AdminToolUpdate(c *gin.Context) {
	data := parseToolFormMap(c)
	h.Svc.Tool.UpdateTool(c.Param("id"), data)
	c.Redirect(http.StatusFound, "/admin/tools")
}

func (h *Handler) AdminToolDelete(c *gin.Context) {
	h.Svc.Tool.DeleteTool(c.Param("id"))
	c.Redirect(http.StatusFound, "/admin/tools")
}

// ─── Categories CRUD ─────────────────────────────────
func (h *Handler) AdminCategoriesList(c *gin.Context) {
	categories, _ := h.Svc.Category.GetAllCategories()
	c.HTML(http.StatusOK, "admin_categories.html", gin.H{"categories": categories, "currentUser": h.currentUser(c)})
}

func (h *Handler) AdminCategoryCreate(c *gin.Context) {
	c.HTML(http.StatusOK, "admin_category_form.html", gin.H{"category": nil, "editing": false, "currentUser": h.currentUser(c)})
}

func (h *Handler) AdminCategoryStore(c *gin.Context) {
	so, _ := strconv.Atoi(c.PostForm("sortOrder"))
	desc := c.PostForm("description"); mt := c.PostForm("metaTitle"); md := c.PostForm("metaDescription"); icon := c.PostForm("icon")
	cat := &models.Category{
		Name: c.PostForm("name"), Slug: utils.CreateSlug(c.PostForm("name")),
		Description: strPtr(desc), Icon: strPtr(icon),
		MetaTitle: strPtr(mt), MetaDescription: strPtr(md), SortOrder: so,
	}
	h.Svc.Category.CreateCategory(cat)
	c.Redirect(http.StatusFound, "/admin/categories")
}

func (h *Handler) AdminCategoryEdit(c *gin.Context) {
	cat, _ := h.Svc.Category.GetCategoryByID(c.Param("id"))
	if cat == nil { c.Redirect(http.StatusFound, "/admin/categories"); return }
	c.HTML(http.StatusOK, "admin_category_form.html", gin.H{"category": cat, "editing": true, "currentUser": h.currentUser(c)})
}

func (h *Handler) AdminCategoryUpdate(c *gin.Context) {
	so, _ := strconv.Atoi(c.PostForm("sortOrder"))
	data := map[string]interface{}{
		"name": c.PostForm("name"), "slug": utils.CreateSlug(c.PostForm("name")),
		"description": c.PostForm("description"), "icon": c.PostForm("icon"),
		"meta_title": c.PostForm("metaTitle"), "meta_description": c.PostForm("metaDescription"),
		"sort_order": so,
	}
	h.Svc.Category.UpdateCategory(c.Param("id"), data)
	c.Redirect(http.StatusFound, "/admin/categories")
}

func (h *Handler) AdminCategoryDelete(c *gin.Context) {
	if err := h.Svc.Category.DeleteCategory(c.Param("id")); err != nil {
		c.Redirect(http.StatusFound, "/admin/categories"); return
	}
	c.Redirect(http.StatusFound, "/admin/categories")
}

// ─── Reviews ─────────────────────────────────────────
func (h *Handler) AdminReviewsList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	result, _ := h.Svc.Review.GetAllReviews(page, 20, c.Query("status"))
	c.HTML(http.StatusOK, "admin_reviews.html", gin.H{
		"reviews": result.Reviews, "total": result.Total, "page": page,
		"filters": gin.H{"status": c.Query("status")}, "currentUser": h.currentUser(c),
	})
}

func (h *Handler) AdminReviewApprove(c *gin.Context) {
	h.Svc.Review.ApproveReview(c.Param("id"))
	c.Redirect(http.StatusFound, "/admin/reviews")
}

func (h *Handler) AdminReviewReject(c *gin.Context) {
	h.Svc.Review.RejectReview(c.Param("id"))
	c.Redirect(http.StatusFound, "/admin/reviews")
}

func (h *Handler) AdminReviewDelete(c *gin.Context) {
	h.Svc.Review.DeleteReview(c.Param("id"))
	c.Redirect(http.StatusFound, "/admin/reviews")
}

// ─── Comparisons CRUD ────────────────────────────────
func (h *Handler) AdminComparisonsList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	result, _ := h.Svc.Comparison.GetAllComparisons(page, 20)
	c.HTML(http.StatusOK, "admin_comparisons.html", gin.H{
		"comparisons": result.Comparisons, "total": result.Total, "page": page, "currentUser": h.currentUser(c),
	})
}

func (h *Handler) AdminComparisonCreate(c *gin.Context) {
	toolResult, _ := h.Svc.Tool.GetAllToolsAdmin(services.ToolFilter{Page: 1, Limit: 100})
	c.HTML(http.StatusOK, "admin_comparison_form.html", gin.H{
		"comparison": nil, "allTools": toolResult.Tools, "editing": false, "currentUser": h.currentUser(c),
	})
}

func (h *Handler) AdminComparisonStore(c *gin.Context) {
	status := c.DefaultPostForm("status", "DRAFT")
	desc := c.PostForm("description"); concl := c.PostForm("conclusion")
	mt := c.PostForm("metaTitle"); md := c.PostForm("metaDescription")
	comp := &models.Comparison{
		Title: c.PostForm("title"), Slug: utils.CreateSlug(c.PostForm("title")),
		Description: strPtr(desc), Conclusion: strPtr(concl),
		MetaTitle: strPtr(mt), MetaDescription: strPtr(md),
		Status: models.ToolStatus(status),
	}
	toolIDs := c.PostFormArray("toolIds")
	h.Svc.Comparison.CreateComparison(comp, toolIDs)
	c.Redirect(http.StatusFound, "/admin/comparisons")
}

func (h *Handler) AdminComparisonEdit(c *gin.Context) {
	comp, err := h.Svc.Comparison.GetComparisonByID(c.Param("id"))
	if err != nil { c.Redirect(http.StatusFound, "/admin/comparisons"); return }
	toolResult, _ := h.Svc.Tool.GetAllToolsAdmin(services.ToolFilter{Page: 1, Limit: 100})
	c.HTML(http.StatusOK, "admin_comparison_form.html", gin.H{
		"comparison": comp, "allTools": toolResult.Tools, "editing": true, "currentUser": h.currentUser(c),
	})
}

func (h *Handler) AdminComparisonUpdate(c *gin.Context) {
	status := c.DefaultPostForm("status", "DRAFT")
	data := map[string]interface{}{
		"title": c.PostForm("title"), "slug": utils.CreateSlug(c.PostForm("title")),
		"description": c.PostForm("description"), "conclusion": c.PostForm("conclusion"),
		"meta_title": c.PostForm("metaTitle"), "meta_description": c.PostForm("metaDescription"),
		"status": status,
	}
	toolIDs := c.PostFormArray("toolIds")
	h.Svc.Comparison.UpdateComparison(c.Param("id"), data, toolIDs)
	c.Redirect(http.StatusFound, "/admin/comparisons")
}

func (h *Handler) AdminComparisonDelete(c *gin.Context) {
	h.Svc.Comparison.DeleteComparison(c.Param("id"))
	c.Redirect(http.StatusFound, "/admin/comparisons")
}

// ─── Blog CRUD ───────────────────────────────────────
func (h *Handler) AdminBlogList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	result, _ := h.Svc.Blog.GetAllPosts(page, 20, c.Query("status"))
	c.HTML(http.StatusOK, "admin_blog.html", gin.H{
		"posts": result.Posts, "total": result.Total, "page": page,
		"filters": gin.H{"status": c.Query("status")}, "currentUser": h.currentUser(c),
	})
}

func (h *Handler) AdminBlogCreate(c *gin.Context) {
	c.HTML(http.StatusOK, "admin_blog_form.html", gin.H{"post": nil, "editing": false, "currentUser": h.currentUser(c)})
}

func (h *Handler) AdminBlogStore(c *gin.Context) {
	user := middleware.GetSessionUser(c)
	status := c.DefaultPostForm("status", "DRAFT")
	excerpt := c.PostForm("excerpt"); cover := c.PostForm("coverImage")
	mt := c.PostForm("metaTitle"); md := c.PostForm("metaDescription")
	post := &models.BlogPost{
		Title: c.PostForm("title"), Slug: utils.CreateSlug(c.PostForm("title")),
		Excerpt: strPtr(excerpt), Content: c.PostForm("content"),
		CoverImage: strPtr(cover), AuthorID: user.ID,
		MetaTitle: strPtr(mt), MetaDescription: strPtr(md),
		Status: models.ToolStatus(status),
	}
	h.Svc.Blog.CreatePost(post)
	c.Redirect(http.StatusFound, "/admin/blog")
}

func (h *Handler) AdminBlogEdit(c *gin.Context) {
	post, err := h.Svc.Blog.GetPostByID(c.Param("id"))
	if err != nil { c.Redirect(http.StatusFound, "/admin/blog"); return }
	c.HTML(http.StatusOK, "admin_blog_form.html", gin.H{"post": post, "editing": true, "currentUser": h.currentUser(c)})
}

func (h *Handler) AdminBlogUpdate(c *gin.Context) {
	status := c.DefaultPostForm("status", "DRAFT")
	data := map[string]interface{}{
		"title": c.PostForm("title"), "slug": utils.CreateSlug(c.PostForm("title")),
		"excerpt": c.PostForm("excerpt"), "content": c.PostForm("content"),
		"cover_image": c.PostForm("coverImage"),
		"meta_title": c.PostForm("metaTitle"), "meta_description": c.PostForm("metaDescription"),
		"status": status,
	}
	h.Svc.Blog.UpdatePost(c.Param("id"), data)
	c.Redirect(http.StatusFound, "/admin/blog")
}

func (h *Handler) AdminBlogDelete(c *gin.Context) {
	h.Svc.Blog.DeletePost(c.Param("id"))
	c.Redirect(http.StatusFound, "/admin/blog")
}

// ─── Ads CRUD ────────────────────────────────────────
func (h *Handler) AdminAdsList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	result, _ := h.Svc.Ad.GetAllAds(page, 20)
	c.HTML(http.StatusOK, "admin_ads.html", gin.H{
		"ads": result.Ads, "total": result.Total, "page": page, "currentUser": h.currentUser(c),
	})
}

func (h *Handler) AdminAdCreate(c *gin.Context) {
	c.HTML(http.StatusOK, "admin_ad_form.html", gin.H{"ad": nil, "editing": false, "currentUser": h.currentUser(c)})
}

func (h *Handler) AdminAdStore(c *gin.Context) {
	startsAt, _ := time.Parse("2006-01-02", c.PostForm("startsAt"))
	endsAt, _ := time.Parse("2006-01-02", c.PostForm("endsAt"))
	imgURL := c.PostForm("imageUrl")
	ad := &models.AdBanner{
		Title: c.PostForm("title"), ImageURL: strPtr(imgURL),
		TargetURL: c.PostForm("targetUrl"),
		Placement: models.AdPlacement(c.PostForm("placement")),
		StartsAt: startsAt, EndsAt: endsAt,
		IsActive: c.PostForm("isActive") == "on",
	}
	h.Svc.Ad.CreateAd(ad)
	c.Redirect(http.StatusFound, "/admin/ads")
}

func (h *Handler) AdminAdEdit(c *gin.Context) {
	ad, err := h.Svc.Ad.GetAdByID(c.Param("id"))
	if err != nil { c.Redirect(http.StatusFound, "/admin/ads"); return }
	c.HTML(http.StatusOK, "admin_ad_form.html", gin.H{"ad": ad, "editing": true, "currentUser": h.currentUser(c)})
}

func (h *Handler) AdminAdUpdate(c *gin.Context) {
	startsAt, _ := time.Parse("2006-01-02", c.PostForm("startsAt"))
	endsAt, _ := time.Parse("2006-01-02", c.PostForm("endsAt"))
	data := map[string]interface{}{
		"title": c.PostForm("title"), "image_url": c.PostForm("imageUrl"),
		"target_url": c.PostForm("targetUrl"), "placement": c.PostForm("placement"),
		"starts_at": startsAt, "ends_at": endsAt,
		"is_active": c.PostForm("isActive") == "on",
	}
	h.Svc.Ad.UpdateAd(c.Param("id"), data)
	c.Redirect(http.StatusFound, "/admin/ads")
}

func (h *Handler) AdminAdDelete(c *gin.Context) {
	h.Svc.Ad.DeleteAd(c.Param("id"))
	c.Redirect(http.StatusFound, "/admin/ads")
}

// ─── Analytics ───────────────────────────────────────
func (h *Handler) AdminAnalytics(c *gin.Context) {
	toolStats, _ := h.Svc.Analytics.GetToolAnalytics(1, 50)
	searches, _ := h.Svc.Analytics.GetSearchAnalytics(30)
	c.HTML(http.StatusOK, "admin_analytics.html", gin.H{
		"toolStats": toolStats.Tools, "searches": searches, "currentUser": h.currentUser(c),
	})
}

// ─── Helpers ─────────────────────────────────────────
func strPtr(s string) *string {
	if s == "" { return nil }
	return &s
}

func parseToolForm(c *gin.Context) *models.AiTool {
	sp, _ := strconv.ParseFloat(c.PostForm("startingPrice"), 64)
	var startingPrice *float64
	if sp > 0 { startingPrice = &sp }

	logoURL := c.PostForm("logoUrl"); websiteURL := c.PostForm("websiteUrl")
	affiliateURL := c.PostForm("affiliateUrl"); billingCycle := c.PostForm("billingCycle")
	metaTitle := c.PostForm("metaTitle"); metaDesc := c.PostForm("metaDescription")

	return &models.AiTool{
		Name: c.PostForm("name"), Slug: utils.CreateSlug(c.PostForm("name")),
		ShortDescription: strPtr(c.PostForm("shortDescription")),
		FullDescription: strPtr(c.PostForm("fullDescription")),
		LogoURL: strPtr(logoURL), WebsiteURL: strPtr(websiteURL),
		AffiliateURL: strPtr(affiliateURL),
		PricingType: models.PricingType(c.DefaultPostForm("pricingType", "FREE")),
		StartingPrice: startingPrice, Currency: c.DefaultPostForm("currency", "USD"),
		BillingCycle: strPtr(billingCycle), CategoryID: c.PostForm("categoryId"),
		Tags: pq.StringArray(filterEmpty(strings.Split(c.PostForm("tags"), ","))),
		Pros: pq.StringArray(filterEmpty(strings.Split(c.PostForm("pros"), "\n"))),
		Cons: pq.StringArray(filterEmpty(strings.Split(c.PostForm("cons"), "\n"))),
		UseCases: pq.StringArray(filterEmpty(strings.Split(c.PostForm("useCases"), "\n"))),
		IsFeatured: c.PostForm("isFeatured") == "on",
		IsSponsored: c.PostForm("isSponsored") == "on",
		Status: models.ToolStatus(c.DefaultPostForm("status", "DRAFT")),
		MetaTitle: strPtr(metaTitle), MetaDescription: strPtr(metaDesc),
	}
}

func parseToolFormMap(c *gin.Context) map[string]interface{} {
	sp, _ := strconv.ParseFloat(c.PostForm("startingPrice"), 64)
	return map[string]interface{}{
		"name": c.PostForm("name"), "slug": utils.CreateSlug(c.PostForm("name")),
		"short_description": c.PostForm("shortDescription"),
		"full_description": c.PostForm("fullDescription"),
		"logo_url": c.PostForm("logoUrl"), "website_url": c.PostForm("websiteUrl"),
		"affiliate_url": c.PostForm("affiliateUrl"),
		"pricing_type": c.DefaultPostForm("pricingType", "FREE"),
		"starting_price": sp, "currency": c.DefaultPostForm("currency", "USD"),
		"billing_cycle": c.PostForm("billingCycle"), "category_id": c.PostForm("categoryId"),
		"tags": pq.StringArray(filterEmpty(strings.Split(c.PostForm("tags"), ","))),
		"pros": pq.StringArray(filterEmpty(strings.Split(c.PostForm("pros"), "\n"))),
		"cons": pq.StringArray(filterEmpty(strings.Split(c.PostForm("cons"), "\n"))),
		"use_cases": pq.StringArray(filterEmpty(strings.Split(c.PostForm("useCases"), "\n"))),
		"is_featured": c.PostForm("isFeatured") == "on",
		"is_sponsored": c.PostForm("isSponsored") == "on",
		"status": c.DefaultPostForm("status", "DRAFT"),
		"meta_title": c.PostForm("metaTitle"), "meta_description": c.PostForm("metaDescription"),
	}
}

func parsePricingPlansForm(c *gin.Context) []models.PricingPlan {
	names := c.PostFormArray("planNames")
	if len(names) == 0 { return nil }
	prices := c.PostFormArray("planPrices")
	features := c.PostFormArray("planFeatures")

	var plans []models.PricingPlan
	for i, name := range names {
		if name == "" { continue }
		price := 0.0
		if i < len(prices) { price, _ = strconv.ParseFloat(prices[i], 64) }
		var feats pq.StringArray
		if i < len(features) { feats = pq.StringArray(filterEmpty(strings.Split(features[i], "\n"))) }
		plans = append(plans, models.PricingPlan{
			Name: name, Price: price, Currency: c.DefaultPostForm("currency", "USD"),
			BillingCycle: strPtr(c.DefaultPostForm("billingCycle", "monthly")),
			Features: feats,
		})
	}
	return plans
}
