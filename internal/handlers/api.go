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

// ─── Public API ──────────────────────────────────────

func (h *Handler) APIHome(c *gin.Context) {
	categories, _ := h.Svc.Category.GetAllCategories()
	featuredTools, _ := h.Svc.Tool.GetFeaturedTools(6)
	latestTools, _ := h.Svc.Tool.GetLatestTools(6)
	comparisons, _ := h.Svc.Comparison.GetPublishedComparisons(4)
	latestReviews, _ := h.Svc.Review.GetLatestReviews(4)
	latestPosts, _ := h.Svc.Blog.GetLatestPosts(4)
	heroAds, _ := h.Svc.Ad.GetActiveAds("HOMEPAGE_TOP")

	c.JSON(http.StatusOK, gin.H{
		"categories": categories, "featuredTools": featuredTools,
		"latestTools": latestTools, "comparisons": comparisons,
		"latestReviews": latestReviews, "latestPosts": latestPosts,
		"heroAds": heroAds,
	})
}

func (h *Handler) APIToolsList(c *gin.Context) {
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
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	categories, _ := h.Svc.Category.GetAllCategories()
	pagination := utils.Paginate(page, 12, result.Total)
	c.JSON(http.StatusOK, gin.H{
		"tools": result.Tools, "categories": categories,
		"pagination": pagination, "total": result.Total,
	})
}

func (h *Handler) APIToolDetail(c *gin.Context) {
	tool, err := h.Svc.Tool.GetToolBySlug(c.Param("slug"))
	if err != nil || tool.Status != "PUBLISHED" {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tool not found"})
		return
	}
	alternatives, _ := h.Svc.Tool.GetAlternatives(tool, 4)
	go h.Svc.Analytics.LogPageView("tool", tool.ID, "/tools/"+tool.Slug, c.ClientIP())
	go h.Svc.Tool.IncrementViews(tool.ID)
	c.JSON(http.StatusOK, gin.H{"tool": tool, "alternatives": alternatives})
}

func (h *Handler) APICategoriesList(c *gin.Context) {
	categories, err := h.Svc.Category.GetAllCategories()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"categories": categories})
}

func (h *Handler) APICategoryDetail(c *gin.Context) {
	category, err := h.Svc.Category.GetCategoryBySlug(c.Param("slug"))
	if err != nil || category == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Category not found"})
		return
	}
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	sort := c.DefaultQuery("sort", "popular")
	result, _ := h.Svc.Tool.GetTools(services.ToolFilter{Page: page, Limit: 12, Category: category.Slug, Sort: sort})
	pagination := utils.Paginate(page, 12, result.Total)
	c.JSON(http.StatusOK, gin.H{
		"category": category, "tools": result.Tools,
		"pagination": pagination, "total": result.Total,
	})
}

func (h *Handler) APIComparisonsList(c *gin.Context) {
	comparisons, _ := h.Svc.Comparison.GetPublishedComparisons(20)
	c.JSON(http.StatusOK, gin.H{"comparisons": comparisons})
}

func (h *Handler) APIComparisonDetail(c *gin.Context) {
	comp, err := h.Svc.Comparison.GetComparisonBySlug(c.Param("slug"))
	if err != nil || comp.Status != "PUBLISHED" {
		c.JSON(http.StatusNotFound, gin.H{"error": "Comparison not found"})
		return
	}
	tools := make([]models.AiTool, 0)
	for _, ct := range comp.Tools {
		tools = append(tools, ct.Tool)
	}
	c.JSON(http.StatusOK, gin.H{"comparison": comp, "tools": tools})
}

func (h *Handler) APIBlogList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	result, _ := h.Svc.Blog.GetPublishedPosts(page, 10)
	pagination := utils.Paginate(page, 10, result.Total)
	c.JSON(http.StatusOK, gin.H{"posts": result.Posts, "pagination": pagination, "total": result.Total})
}

func (h *Handler) APIBlogDetail(c *gin.Context) {
	post, err := h.Svc.Blog.GetPostBySlug(c.Param("slug"))
	if err != nil || post.Status != "PUBLISHED" {
		c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
		return
	}
	relatedPosts, _ := h.Svc.Blog.GetRelatedPosts(post, 3)
	c.JSON(http.StatusOK, gin.H{"post": post, "relatedPosts": relatedPosts})
}

func (h *Handler) APISearch(c *gin.Context) {
	q := strings.TrimSpace(c.Query("q"))
	if q == "" {
		c.JSON(http.StatusOK, gin.H{"tools": []interface{}{}, "posts": []interface{}{}, "totalTools": 0, "totalPosts": 0})
		return
	}
	toolResult, _ := h.Svc.Tool.GetTools(services.ToolFilter{Search: q, Limit: 20})
	matchingPosts, _ := h.Svc.Blog.SearchPosts(q, 10)
	go h.Svc.Analytics.LogSearchQuery(q, int(toolResult.Total)+len(matchingPosts), c.ClientIP())
	c.JSON(http.StatusOK, gin.H{
		"q": q, "tools": toolResult.Tools, "posts": matchingPosts,
		"totalTools": toolResult.Total, "totalPosts": len(matchingPosts),
	})
}

func (h *Handler) APIReviewSubmit(c *gin.Context) {
	user := middleware.GetSessionUser(c)
	if user == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Login required"})
		return
	}
	var body struct {
		ToolSlug string   `json:"toolSlug"`
		Rating   int      `json:"rating"`
		Title    string   `json:"title"`
		Content  string   `json:"content"`
		Pros     []string `json:"pros"`
		Cons     []string `json:"cons"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}
	tool, err := h.Svc.Tool.GetToolBySlug(body.ToolSlug)
	if err != nil || tool.Status != "PUBLISHED" {
		c.JSON(http.StatusNotFound, gin.H{"error": "Tool not found"})
		return
	}
	review := &models.Review{
		ToolID: tool.ID, UserID: user.ID, Rating: body.Rating,
		Title: body.Title, Content: body.Content,
		Pros: pq.StringArray(body.Pros), Cons: pq.StringArray(body.Cons),
	}
	if err := h.Svc.Review.SubmitReview(review); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "Review submitted for approval", "review": review})
}

// ─── Auth API ────────────────────────────────────────

func (h *Handler) APILogin(c *gin.Context) {
	var body struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}
	user, err := h.Svc.Auth.Login(body.Email, body.Password)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}
	middleware.SetSessionUser(c, user)
	c.JSON(http.StatusOK, gin.H{"user": user})
}

func (h *Handler) APIRegister(c *gin.Context) {
	var body struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}
	if len(body.Password) < 8 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Password must be at least 8 characters"})
		return
	}
	user, err := h.Svc.Auth.Register(body.Name, body.Email, body.Password)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	middleware.SetSessionUser(c, user)
	c.JSON(http.StatusCreated, gin.H{"user": user})
}

func (h *Handler) APIMe(c *gin.Context) {
	user := middleware.GetSessionUser(c)
	if user == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Not authenticated"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"user": user})
}

func (h *Handler) APILogout(c *gin.Context) {
	middleware.ClearSession(c)
	c.JSON(http.StatusOK, gin.H{"message": "Logged out"})
}

// ─── Admin API ───────────────────────────────────────

func (h *Handler) APIAdminDashboard(c *gin.Context) {
	stats, _ := h.Svc.Analytics.GetDashboardStats()
	c.JSON(http.StatusOK, gin.H{"stats": stats})
}

func (h *Handler) APIAdminToolsList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	result, _ := h.Svc.Tool.GetAllToolsAdmin(services.ToolFilter{
		Page: page, Limit: 20, Status: c.Query("status"), Search: c.Query("search"),
	})
	c.JSON(http.StatusOK, gin.H{"tools": result.Tools, "total": result.Total, "page": page})
}

func (h *Handler) APIAdminToolStore(c *gin.Context) {
	var body struct {
		Name             string   `json:"name"`
		ShortDescription string   `json:"shortDescription"`
		FullDescription  string   `json:"fullDescription"`
		LogoURL          string   `json:"logoUrl"`
		WebsiteURL       string   `json:"websiteUrl"`
		AffiliateURL     string   `json:"affiliateUrl"`
		PricingType      string   `json:"pricingType"`
		StartingPrice    float64  `json:"startingPrice"`
		Currency         string   `json:"currency"`
		BillingCycle     string   `json:"billingCycle"`
		CategoryID       string   `json:"categoryId"`
		Tags             []string `json:"tags"`
		Pros             []string `json:"pros"`
		Cons             []string `json:"cons"`
		UseCases         []string `json:"useCases"`
		IsFeatured       bool     `json:"isFeatured"`
		IsSponsored      bool     `json:"isSponsored"`
		Status           string   `json:"status"`
		MetaTitle        string   `json:"metaTitle"`
		MetaDescription  string   `json:"metaDescription"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}
	var sp *float64
	if body.StartingPrice > 0 {
		sp = &body.StartingPrice
	}
	tool := &models.AiTool{
		Name: body.Name, Slug: utils.CreateSlug(body.Name),
		ShortDescription: strPtr(body.ShortDescription), FullDescription: strPtr(body.FullDescription),
		LogoURL: strPtr(body.LogoURL), WebsiteURL: strPtr(body.WebsiteURL),
		AffiliateURL: strPtr(body.AffiliateURL),
		PricingType: models.PricingType(body.PricingType), StartingPrice: sp,
		Currency: body.Currency, BillingCycle: strPtr(body.BillingCycle),
		CategoryID: body.CategoryID, Tags: pq.StringArray(body.Tags),
		Pros: pq.StringArray(body.Pros), Cons: pq.StringArray(body.Cons),
		UseCases: pq.StringArray(body.UseCases),
		IsFeatured: body.IsFeatured, IsSponsored: body.IsSponsored,
		Status:          models.ToolStatus(body.Status),
		MetaTitle:       strPtr(body.MetaTitle),
		MetaDescription: strPtr(body.MetaDescription),
	}
	if err := h.Svc.Tool.CreateTool(tool, nil); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"tool": tool})
}

func (h *Handler) APIAdminToolUpdate(c *gin.Context) {
	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}
	if name, ok := body["name"].(string); ok {
		body["slug"] = utils.CreateSlug(name)
	}
	if err := h.Svc.Tool.UpdateTool(c.Param("id"), body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Tool updated"})
}

func (h *Handler) APIAdminToolDelete(c *gin.Context) {
	if err := h.Svc.Tool.DeleteTool(c.Param("id")); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Tool deleted"})
}

func (h *Handler) APIAdminCategoriesList(c *gin.Context) {
	categories, _ := h.Svc.Category.GetAllCategories()
	c.JSON(http.StatusOK, gin.H{"categories": categories})
}

func (h *Handler) APIAdminCategoryStore(c *gin.Context) {
	var body struct {
		Name            string `json:"name"`
		Description     string `json:"description"`
		Icon            string `json:"icon"`
		MetaTitle       string `json:"metaTitle"`
		MetaDescription string `json:"metaDescription"`
		SortOrder       int    `json:"sortOrder"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}
	cat := &models.Category{
		Name: body.Name, Slug: utils.CreateSlug(body.Name),
		Description: strPtr(body.Description), Icon: strPtr(body.Icon),
		MetaTitle: strPtr(body.MetaTitle), MetaDescription: strPtr(body.MetaDescription),
		SortOrder: body.SortOrder,
	}
	h.Svc.Category.CreateCategory(cat)
	c.JSON(http.StatusCreated, gin.H{"category": cat})
}

func (h *Handler) APIAdminCategoryUpdate(c *gin.Context) {
	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}
	if name, ok := body["name"].(string); ok {
		body["slug"] = utils.CreateSlug(name)
	}
	h.Svc.Category.UpdateCategory(c.Param("id"), body)
	c.JSON(http.StatusOK, gin.H{"message": "Category updated"})
}

func (h *Handler) APIAdminCategoryDelete(c *gin.Context) {
	if err := h.Svc.Category.DeleteCategory(c.Param("id")); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Category deleted"})
}

func (h *Handler) APIAdminReviewsList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	result, _ := h.Svc.Review.GetAllReviews(page, 20, c.Query("status"))
	c.JSON(http.StatusOK, gin.H{"reviews": result.Reviews, "total": result.Total, "page": page})
}

func (h *Handler) APIAdminReviewApprove(c *gin.Context) {
	h.Svc.Review.ApproveReview(c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"message": "Review approved"})
}

func (h *Handler) APIAdminReviewReject(c *gin.Context) {
	h.Svc.Review.RejectReview(c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"message": "Review rejected"})
}

func (h *Handler) APIAdminReviewDelete(c *gin.Context) {
	h.Svc.Review.DeleteReview(c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"message": "Review deleted"})
}

func (h *Handler) APIAdminComparisonsList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	result, _ := h.Svc.Comparison.GetAllComparisons(page, 20)
	c.JSON(http.StatusOK, gin.H{"comparisons": result.Comparisons, "total": result.Total, "page": page})
}

func (h *Handler) APIAdminComparisonStore(c *gin.Context) {
	var body struct {
		Title           string   `json:"title"`
		Description     string   `json:"description"`
		Conclusion      string   `json:"conclusion"`
		MetaTitle       string   `json:"metaTitle"`
		MetaDescription string   `json:"metaDescription"`
		Status          string   `json:"status"`
		ToolIDs         []string `json:"toolIds"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}
	comp := &models.Comparison{
		Title: body.Title, Slug: utils.CreateSlug(body.Title),
		Description: strPtr(body.Description), Conclusion: strPtr(body.Conclusion),
		MetaTitle: strPtr(body.MetaTitle), MetaDescription: strPtr(body.MetaDescription),
		Status: models.ToolStatus(body.Status),
	}
	h.Svc.Comparison.CreateComparison(comp, body.ToolIDs)
	c.JSON(http.StatusCreated, gin.H{"comparison": comp})
}

func (h *Handler) APIAdminComparisonUpdate(c *gin.Context) {
	var body struct {
		Data    map[string]interface{} `json:"data"`
		ToolIDs []string               `json:"toolIds"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}
	if name, ok := body.Data["title"].(string); ok {
		body.Data["slug"] = utils.CreateSlug(name)
	}
	h.Svc.Comparison.UpdateComparison(c.Param("id"), body.Data, body.ToolIDs)
	c.JSON(http.StatusOK, gin.H{"message": "Comparison updated"})
}

func (h *Handler) APIAdminComparisonDelete(c *gin.Context) {
	h.Svc.Comparison.DeleteComparison(c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"message": "Comparison deleted"})
}

func (h *Handler) APIAdminBlogList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	result, _ := h.Svc.Blog.GetAllPosts(page, 20, c.Query("status"))
	c.JSON(http.StatusOK, gin.H{"posts": result.Posts, "total": result.Total, "page": page})
}

func (h *Handler) APIAdminBlogStore(c *gin.Context) {
	user := middleware.GetSessionUser(c)
	var body struct {
		Title           string `json:"title"`
		Excerpt         string `json:"excerpt"`
		Content         string `json:"content"`
		CoverImage      string `json:"coverImage"`
		MetaTitle       string `json:"metaTitle"`
		MetaDescription string `json:"metaDescription"`
		Status          string `json:"status"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}
	post := &models.BlogPost{
		Title: body.Title, Slug: utils.CreateSlug(body.Title),
		Excerpt: strPtr(body.Excerpt), Content: body.Content,
		CoverImage: strPtr(body.CoverImage), AuthorID: user.ID,
		MetaTitle: strPtr(body.MetaTitle), MetaDescription: strPtr(body.MetaDescription),
		Status: models.ToolStatus(body.Status),
	}
	h.Svc.Blog.CreatePost(post)
	c.JSON(http.StatusCreated, gin.H{"post": post})
}

func (h *Handler) APIAdminBlogUpdate(c *gin.Context) {
	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}
	if title, ok := body["title"].(string); ok {
		body["slug"] = utils.CreateSlug(title)
	}
	h.Svc.Blog.UpdatePost(c.Param("id"), body)
	c.JSON(http.StatusOK, gin.H{"message": "Post updated"})
}

func (h *Handler) APIAdminBlogDelete(c *gin.Context) {
	h.Svc.Blog.DeletePost(c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"message": "Post deleted"})
}

func (h *Handler) APIAdminAdsList(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	result, _ := h.Svc.Ad.GetAllAds(page, 20)
	c.JSON(http.StatusOK, gin.H{"ads": result.Ads, "total": result.Total, "page": page})
}

func (h *Handler) APIAdminAdStore(c *gin.Context) {
	var body struct {
		Title     string `json:"title"`
		ImageURL  string `json:"imageUrl"`
		TargetURL string `json:"targetUrl"`
		Placement string `json:"placement"`
		StartsAt  string `json:"startsAt"`
		EndsAt    string `json:"endsAt"`
		IsActive  bool   `json:"isActive"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}
	startsAt, _ := time.Parse("2006-01-02", body.StartsAt)
	endsAt, _ := time.Parse("2006-01-02", body.EndsAt)
	ad := &models.AdBanner{
		Title: body.Title, ImageURL: strPtr(body.ImageURL),
		TargetURL: body.TargetURL, Placement: models.AdPlacement(body.Placement),
		StartsAt: startsAt, EndsAt: endsAt, IsActive: body.IsActive,
	}
	h.Svc.Ad.CreateAd(ad)
	c.JSON(http.StatusCreated, gin.H{"ad": ad})
}

func (h *Handler) APIAdminAdUpdate(c *gin.Context) {
	var body map[string]interface{}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}
	h.Svc.Ad.UpdateAd(c.Param("id"), body)
	c.JSON(http.StatusOK, gin.H{"message": "Ad updated"})
}

func (h *Handler) APIAdminAdDelete(c *gin.Context) {
	h.Svc.Ad.DeleteAd(c.Param("id"))
	c.JSON(http.StatusOK, gin.H{"message": "Ad deleted"})
}

func (h *Handler) APIAdminAnalytics(c *gin.Context) {
	toolStats, _ := h.Svc.Analytics.GetToolAnalytics(1, 50)
	searches, _ := h.Svc.Analytics.GetSearchAnalytics(30)
	c.JSON(http.StatusOK, gin.H{"toolStats": toolStats.Tools, "searches": searches})
}
