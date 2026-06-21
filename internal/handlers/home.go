package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

// HomeIndex renders the homepage.
func (h *Handler) HomeIndex(c *gin.Context) {
	categories, _ := h.Svc.Category.GetAllCategories()
	featuredTools, _ := h.Svc.Tool.GetFeaturedTools(6)
	latestTools, _ := h.Svc.Tool.GetLatestTools(6)
	comparisons, _ := h.Svc.Comparison.GetPublishedComparisons(4)
	latestReviews, _ := h.Svc.Review.GetLatestReviews(4)
	latestPosts, _ := h.Svc.Blog.GetLatestPosts(4)
	heroAds, _ := h.Svc.Ad.GetActiveAds("HOMEPAGE_TOP")

	seo := h.SEO.Meta("Find the Best AI Tools for Your Workflow",
		"Discover, compare, and review the best AI tools. ChatGPT, Midjourney, Claude, Runway & more.",
		"/", false, "", "")

	c.HTML(http.StatusOK, "home.html", gin.H{
		"seo": seo, "categories": categories, "featuredTools": featuredTools,
		"latestTools": latestTools, "comparisons": comparisons,
		"latestReviews": latestReviews, "latestPosts": latestPosts, "heroAds": heroAds,
		"site": h.siteData(), "currentUser": h.currentUser(c),
	})
}

func (h *Handler) siteData() gin.H {
	return gin.H{
		"name": h.Cfg.SiteName, "url": h.Cfg.SiteURL,
		"adsenseClientId": h.Cfg.Adsense.ClientID, "adsenseSlotId": h.Cfg.Adsense.SlotID,
		"gaTrackingId": h.Cfg.GA.TrackingID,
	}
}

func (h *Handler) currentUser(c *gin.Context) interface{} {
	u, _ := c.Get("currentUser")
	return u
}
