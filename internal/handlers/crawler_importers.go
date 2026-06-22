package handlers

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/ai-tools-directory/internal/models"
	"github.com/gin-gonic/gin"
)

// ─── Product Hunt Import ─────────────────────────────

// APIImportProductHunt triggers a Product Hunt topic search import.
func (h *Handler) APIImportProductHunt(c *gin.Context) {
	if h.Svc.ProductHunt == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Product Hunt service not initialized"})
		return
	}
	var req struct {
		Topics []string `json:"topics"`
	}
	if err := c.ShouldBindJSON(&req); err != nil || len(req.Topics) == 0 {
		// Default AI topics
		req.Topics = []string{
			"artificial-intelligence", "ai", "productivity",
			"developer-tools", "design-tools", "chatbot",
		}
	}

	userID := c.GetString("user_id")
	job, err := h.Svc.ProductHunt.SearchByTopics(req.Topics, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"job": job, "message": "Product Hunt import started"})
}

// ─── GitHub Topic Import ─────────────────────────────

// APIImportGitHub triggers a GitHub topic search import.
func (h *Handler) APIImportGitHub(c *gin.Context) {
	if h.Svc.GitHub == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "GitHub service not initialized"})
		return
	}
	var req struct {
		Topics   []string `json:"topics"`
		MinStars int      `json:"minStars"`
	}
	if err := c.ShouldBindJSON(&req); err != nil || len(req.Topics) == 0 {
		req.Topics = []string{
			"artificial-intelligence", "llm", "ai-agent", "rag",
			"stable-diffusion", "text-to-speech", "speech-to-text",
			"computer-vision", "ai-tool", "chatbot",
		}
	}
	if req.MinStars < 1 {
		req.MinStars = 100
	}

	userID := c.GetString("user_id")
	job, err := h.Svc.GitHub.SearchByTopics(req.Topics, req.MinStars, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"job": job, "message": "GitHub import started"})
}

// ─── RSS Feed Management ─────────────────────────────

// APIFetchRSS fetches an RSS feed for a specific tool.
func (h *Handler) APIFetchRSS(c *gin.Context) {
	if h.Svc.RSS == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "RSS service not initialized"})
		return
	}
	var req struct {
		ToolID  string `json:"toolId" binding:"required"`
		FeedURL string `json:"feedUrl" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "toolId and feedUrl required"})
		return
	}

	created, err := h.Svc.RSS.FetchRSSForTool(req.ToolID, req.FeedURL)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "RSS fetched", "newUpdates": created})
}

// APIFetchAllRSS fetches all active RSS data sources.
func (h *Handler) APIFetchAllRSS(c *gin.Context) {
	if h.Svc.RSS == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "RSS service not initialized"})
		return
	}
	created, errors, err := h.Svc.RSS.FetchAllRSSFeeds()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"message":    "RSS fetch completed",
		"newUpdates": created,
		"errors":     errors,
	})
}

// ─── Data Sources CRUD ───────────────────────────────

func (h *Handler) APIGetDataSources(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	sources, total, err := h.CrawlerService.GetDataSources(page, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch data sources"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"dataSources": sources, "total": total})
}

func (h *Handler) APICreateDataSource(c *gin.Context) {
	var req struct {
		ToolID     string `json:"toolId" binding:"required"`
		SourceType string `json:"sourceType" binding:"required"`
		SourceURL  string `json:"sourceUrl" binding:"required"`
		Notes      string `json:"notes"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "toolId, sourceType, sourceUrl required"})
		return
	}

	notes := req.Notes
	ds := &models.DataSource{
		ToolID:     req.ToolID,
		SourceType: models.SourceType(req.SourceType),
		SourceURL:  req.SourceURL,
		Status:     models.DataSourceActive,
		Notes:      &notes,
	}
	if err := h.CrawlerService.CreateDataSource(ds); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"dataSource": ds})
}

func (h *Handler) APIUpdateDataSource(c *gin.Context) {
	var data map[string]interface{}
	if err := c.ShouldBindJSON(&data); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}
	delete(data, "id")
	if err := h.CrawlerService.UpdateDataSource(c.Param("id"), data); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Updated"})
}

func (h *Handler) APIDeleteDataSource(c *gin.Context) {
	if err := h.CrawlerService.DeleteDataSource(c.Param("id")); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Deleted"})
}

// ─── Tool Updates ────────────────────────────────────

func (h *Handler) APIGetToolUpdates(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	var reviewed *bool
	if r := c.Query("reviewed"); r != "" {
		v := strings.ToLower(r) == "true"
		reviewed = &v
	}
	updates, total, err := h.CrawlerService.GetAllToolUpdates(page, limit, reviewed)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch updates"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"updates": updates, "total": total})
}

func (h *Handler) APIMarkUpdateReviewed(c *gin.Context) {
	if err := h.CrawlerService.MarkUpdateReviewed(c.Param("id")); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Marked as reviewed"})
}
