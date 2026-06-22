// Package routes sets up all application routes.
package routes

import (
	"github.com/ai-tools-directory/internal/handlers"
	"github.com/ai-tools-directory/internal/middleware"
	"github.com/gin-gonic/gin"
)

// Setup configures all routes on the gin engine.
func Setup(r *gin.Engine, h *handlers.Handler) {
	// Global middleware
	r.Use(middleware.AttachUser())

	// SEO
	r.GET("/robots.txt", h.Robots)
	r.GET("/sitemap.xml", h.Sitemap)

	// Home
	r.GET("/", h.HomeIndex)

	// Auth
	r.GET("/login", h.ShowLogin)
	r.POST("/login", h.Login)
	r.GET("/register", h.ShowRegister)
	r.POST("/register", h.Register)
	r.GET("/logout", h.Logout)

	// Tools
	r.GET("/tools", h.ToolIndex)
	r.GET("/tools/:slug", h.ToolShow)

	// Categories
	r.GET("/categories", h.CategoryList)
	r.GET("/categories/:slug", h.CategoryShow)

	// Comparisons
	r.GET("/compare", h.ComparisonList)
	r.GET("/compare/:slug", h.ComparisonShow)

	// Blog
	r.GET("/blog", h.BlogIndex)
	r.GET("/blog/:slug", h.BlogShow)

	// Search
	r.GET("/search", h.Search)

	// Reviews (auth required)
	auth := r.Group("/")
	auth.Use(middleware.IsAuthenticated())
	{
		auth.GET("/tools/:slug/review", h.ReviewForm)
		auth.POST("/tools/:slug/review", h.ReviewSubmit)
	}

	// Affiliate redirect
	r.GET("/go/:slug", h.AffiliateRedirect)

	// ─── Admin Routes ────────────────────────────────
	admin := r.Group("/admin")
	admin.Use(middleware.IsAdmin())
	{
		admin.GET("/", h.AdminDashboard)

		// Tools
		admin.GET("/tools", h.AdminToolsList)
		admin.GET("/tools/create", h.AdminToolCreate)
		admin.POST("/tools", h.AdminToolStore)
		admin.GET("/tools/:id/edit", h.AdminToolEdit)
		admin.POST("/tools/:id", h.AdminToolUpdate)
		admin.POST("/tools/:id/delete", h.AdminToolDelete)

		// Categories
		admin.GET("/categories", h.AdminCategoriesList)
		admin.GET("/categories/create", h.AdminCategoryCreate)
		admin.POST("/categories", h.AdminCategoryStore)
		admin.GET("/categories/:id/edit", h.AdminCategoryEdit)
		admin.POST("/categories/:id", h.AdminCategoryUpdate)
		admin.POST("/categories/:id/delete", h.AdminCategoryDelete)

		// Reviews
		admin.GET("/reviews", h.AdminReviewsList)
		admin.POST("/reviews/:id/approve", h.AdminReviewApprove)
		admin.POST("/reviews/:id/reject", h.AdminReviewReject)
		admin.POST("/reviews/:id/delete", h.AdminReviewDelete)

		// Comparisons
		admin.GET("/comparisons", h.AdminComparisonsList)
		admin.GET("/comparisons/create", h.AdminComparisonCreate)
		admin.POST("/comparisons", h.AdminComparisonStore)
		admin.GET("/comparisons/:id/edit", h.AdminComparisonEdit)
		admin.POST("/comparisons/:id", h.AdminComparisonUpdate)
		admin.POST("/comparisons/:id/delete", h.AdminComparisonDelete)

		// Blog
		admin.GET("/blog", h.AdminBlogList)
		admin.GET("/blog/create", h.AdminBlogCreate)
		admin.POST("/blog", h.AdminBlogStore)
		admin.GET("/blog/:id/edit", h.AdminBlogEdit)
		admin.POST("/blog/:id", h.AdminBlogUpdate)
		admin.POST("/blog/:id/delete", h.AdminBlogDelete)

		// Ads
		admin.GET("/ads", h.AdminAdsList)
		admin.GET("/ads/create", h.AdminAdCreate)
		admin.POST("/ads", h.AdminAdStore)
		admin.GET("/ads/:id/edit", h.AdminAdEdit)
		admin.POST("/ads/:id", h.AdminAdUpdate)
		admin.POST("/ads/:id/delete", h.AdminAdDelete)

		// Analytics
		admin.GET("/analytics", h.AdminAnalytics)
	}

	// ─── JSON API Routes ─────────────────────────────
	api := r.Group("/api/v1")
	api.Use(middleware.CORS("http://localhost:3000,http://localhost:3001"))
	{
		// Public
		api.GET("/home", h.APIHome)
		api.GET("/tools", h.APIToolsList)
		api.GET("/tools/:slug", h.APIToolDetail)
		api.GET("/categories", h.APICategoriesList)
		api.GET("/categories/:slug", h.APICategoryDetail)
		api.GET("/comparisons", h.APIComparisonsList)
		api.GET("/comparisons/:slug", h.APIComparisonDetail)
		api.GET("/blog", h.APIBlogList)
		api.GET("/blog/:slug", h.APIBlogDetail)
		api.GET("/search", h.APISearch)

		// Auth
		api.POST("/auth/login", h.APILogin)
		api.POST("/auth/register", h.APIRegister)
		api.GET("/auth/me", h.APIMe)
		api.POST("/auth/logout", h.APILogout)

		// Reviews
		api.POST("/reviews", h.APIReviewSubmit)

		// Affiliate
		api.GET("/go/:slug", h.AffiliateRedirect)

		// Admin API
		adminAPI := api.Group("/admin")
		adminAPI.Use(middleware.IsAdmin())
		{
			adminAPI.GET("/dashboard", h.APIAdminDashboard)
			adminAPI.GET("/tools", h.APIAdminToolsList)
			adminAPI.POST("/tools", h.APIAdminToolStore)
			adminAPI.PUT("/tools/:id", h.APIAdminToolUpdate)
			adminAPI.DELETE("/tools/:id", h.APIAdminToolDelete)
			adminAPI.GET("/categories", h.APIAdminCategoriesList)
			adminAPI.POST("/categories", h.APIAdminCategoryStore)
			adminAPI.PUT("/categories/:id", h.APIAdminCategoryUpdate)
			adminAPI.DELETE("/categories/:id", h.APIAdminCategoryDelete)
			adminAPI.GET("/reviews", h.APIAdminReviewsList)
			adminAPI.POST("/reviews/:id/approve", h.APIAdminReviewApprove)
			adminAPI.POST("/reviews/:id/reject", h.APIAdminReviewReject)
			adminAPI.DELETE("/reviews/:id", h.APIAdminReviewDelete)
			adminAPI.GET("/comparisons", h.APIAdminComparisonsList)
			adminAPI.POST("/comparisons", h.APIAdminComparisonStore)
			adminAPI.PUT("/comparisons/:id", h.APIAdminComparisonUpdate)
			adminAPI.DELETE("/comparisons/:id", h.APIAdminComparisonDelete)
			adminAPI.GET("/blog", h.APIAdminBlogList)
			adminAPI.POST("/blog", h.APIAdminBlogStore)
			adminAPI.PUT("/blog/:id", h.APIAdminBlogUpdate)
			adminAPI.DELETE("/blog/:id", h.APIAdminBlogDelete)
			adminAPI.GET("/ads", h.APIAdminAdsList)
			adminAPI.POST("/ads", h.APIAdminAdStore)
			adminAPI.PUT("/ads/:id", h.APIAdminAdUpdate)
			adminAPI.DELETE("/ads/:id", h.APIAdminAdDelete)
			adminAPI.GET("/analytics", h.APIAdminAnalytics)

			// Crawler Pipeline
			adminAPI.POST("/crawl-jobs", h.APICreateCrawlJob)
			adminAPI.GET("/crawl-jobs", h.APIGetCrawlJobs)
			adminAPI.GET("/crawl-jobs/:id", h.APIGetCrawlJob)
			adminAPI.GET("/pending-tools", h.APIGetPendingTools)
			adminAPI.GET("/pending-tools/:id", h.APIGetPendingTool)
			adminAPI.PUT("/pending-tools/:id", h.APIUpdatePendingTool)
			adminAPI.POST("/pending-tools/:id/approve", h.APIApprovePendingTool)
			adminAPI.POST("/pending-tools/:id/reject", h.APIRejectPendingTool)
			adminAPI.POST("/import/csv", h.APIImportCSV)
			adminAPI.POST("/import/json", h.APIImportJSON)

			// New Importers
			adminAPI.POST("/import/producthunt", h.APIImportProductHunt)
			adminAPI.POST("/import/github", h.APIImportGitHub)
			adminAPI.POST("/rss/fetch", h.APIFetchRSS)
			adminAPI.POST("/rss/fetch-all", h.APIFetchAllRSS)

			// Data Sources
			adminAPI.GET("/data-sources", h.APIGetDataSources)
			adminAPI.POST("/data-sources", h.APICreateDataSource)
			adminAPI.PUT("/data-sources/:id", h.APIUpdateDataSource)
			adminAPI.DELETE("/data-sources/:id", h.APIDeleteDataSource)

			// Tool Updates
			adminAPI.GET("/tool-updates", h.APIGetToolUpdates)
			adminAPI.POST("/tool-updates/:id/reviewed", h.APIMarkUpdateReviewed)
		}
	}
}
