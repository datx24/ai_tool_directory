package handlers

import (
	"encoding/csv"
	"encoding/json"
	"io"
	"net/http"
	"strconv"
	"strings"

	"github.com/ai-tools-directory/internal/models"
	"github.com/ai-tools-directory/internal/services"
	"github.com/gin-gonic/gin"
)

// ─── Crawl Jobs ──────────────────────────────────────

// APICreateCrawlJob creates a new crawl job and starts it.
func (h *Handler) APICreateCrawlJob(c *gin.Context) {
	var req struct {
		SourceType string `json:"sourceType" binding:"required"`
		SourceURL  string `json:"sourceUrl" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "sourceType and sourceUrl required"})
		return
	}

	userID := c.GetString("user_id")
	job, err := h.CrawlerService.CreateCrawlJob(models.SourceType(req.SourceType), req.SourceURL, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Start crawl asynchronously
	h.CrawlerService.RunCrawlJob(job.ID)

	c.JSON(http.StatusCreated, gin.H{"job": job, "message": "Crawl job created and started"})
}

// APIGetCrawlJobs returns a list of crawl jobs.
func (h *Handler) APIGetCrawlJobs(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))

	jobs, total, err := h.CrawlerService.GetCrawlJobs(page, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch crawl jobs"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"jobs": jobs, "total": total})
}

// APIGetCrawlJob returns a single crawl job with its snapshots.
func (h *Handler) APIGetCrawlJob(c *gin.Context) {
	job, err := h.CrawlerService.GetCrawlJob(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Crawl job not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"job": job})
}

// ─── Pending Tools ───────────────────────────────────

// APIGetPendingTools returns paginated pending tools.
func (h *Handler) APIGetPendingTools(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	status := c.Query("status")

	tools, total, err := h.CrawlerService.GetPendingTools(page, limit, status)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch pending tools"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"pendingTools": tools, "total": total})
}

// APIGetPendingTool returns a single pending tool.
func (h *Handler) APIGetPendingTool(c *gin.Context) {
	pt, err := h.CrawlerService.GetPendingTool(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Pending tool not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"pendingTool": pt})
}

// APIUpdatePendingTool updates a pending tool's editable fields.
func (h *Handler) APIUpdatePendingTool(c *gin.Context) {
	var data map[string]interface{}
	if err := c.ShouldBindJSON(&data); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request body"})
		return
	}
	// Don't allow status change via this endpoint
	delete(data, "status")
	delete(data, "id")

	if err := h.CrawlerService.UpdatePendingTool(c.Param("id"), data); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Updated"})
}

// APIApprovePendingTool approves a pending tool and creates a published AiTool.
func (h *Handler) APIApprovePendingTool(c *gin.Context) {
	var req struct {
		CategoryID    string `json:"categoryId" binding:"required"`
		ReviewerNotes string `json:"reviewerNotes"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "categoryId is required"})
		return
	}

	tool, err := h.CrawlerService.ApprovePendingTool(c.Param("id"), req.CategoryID, req.ReviewerNotes)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"tool": tool, "message": "Tool approved and published"})
}

// APIRejectPendingTool rejects a pending tool.
func (h *Handler) APIRejectPendingTool(c *gin.Context) {
	var req struct {
		Reason string `json:"reason"`
	}
	c.ShouldBindJSON(&req)
	if err := h.CrawlerService.RejectPendingTool(c.Param("id"), req.Reason); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to reject"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Rejected"})
}

// ─── CSV/JSON Import ─────────────────────────────────

// APIImportCSV imports tools from a CSV file upload.
func (h *Handler) APIImportCSV(c *gin.Context) {
	file, _, err := c.Request.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No file uploaded"})
		return
	}
	defer file.Close()

	reader := csv.NewReader(file)
	header, err := reader.Read()
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Cannot read CSV header"})
		return
	}

	// Map header to column indices
	colMap := make(map[string]int)
	for i, col := range header {
		colMap[normalizeHeader(col)] = i
	}

	var records []services.ImportToolRecord
	for {
		row, err := reader.Read()
		if err == io.EOF { break }
		if err != nil { continue }

		rec := services.ImportToolRecord{
			Name:        getCol(row, colMap, "name"),
			WebsiteURL:  getCol(row, colMap, "website_url"),
			Description: getCol(row, colMap, "description"),
			PricingType: getCol(row, colMap, "pricing_type"),
			LogoURL:     getCol(row, colMap, "logo_url"),
		}
		if price := getCol(row, colMap, "starting_price"); price != "" {
			if p, err := strconv.ParseFloat(price, 64); err == nil {
				rec.StartingPrice = p
			}
		}
		if cats := getCol(row, colMap, "categories"); cats != "" {
			rec.Categories = splitCSVField(cats)
		}
		if tags := getCol(row, colMap, "tags"); tags != "" {
			rec.Tags = splitCSVField(tags)
		}
		records = append(records, rec)
	}

	userID := c.GetString("user_id")
	created, skipped, err := h.CrawlerService.ImportFromRecords(records, models.SourceCSV, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"message": "Import completed",
		"created": created,
		"skipped": skipped,
		"total":   len(records),
	})
}

// APIImportJSON imports tools from a JSON request body.
func (h *Handler) APIImportJSON(c *gin.Context) {
	var req struct {
		Tools []services.ImportToolRecord `json:"tools" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		body, _ := io.ReadAll(c.Request.Body)
		// Try parsing as array directly
		var tools []services.ImportToolRecord
		if err := json.Unmarshal(body, &tools); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JSON format"})
			return
		}
		req.Tools = tools
	}

	userID := c.GetString("user_id")
	created, skipped, err := h.CrawlerService.ImportFromRecords(req.Tools, models.SourceJSON, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"message": "Import completed",
		"created": created,
		"skipped": skipped,
		"total":   len(req.Tools),
	})
}

// ─── CSV Helpers ─────────────────────────────────────

func normalizeHeader(s string) string {
	s = strings.TrimSpace(strings.ToLower(s))
	s = strings.ReplaceAll(s, " ", "_")
	s = strings.ReplaceAll(s, "-", "_")
	return s
}

func getCol(row []string, colMap map[string]int, key string) string {
	if idx, ok := colMap[key]; ok && idx < len(row) {
		return strings.TrimSpace(row[idx])
	}
	return ""
}

func splitCSVField(s string) []string {
	parts := strings.Split(s, ";")
	if len(parts) <= 1 {
		parts = strings.Split(s, ",")
	}
	var result []string
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p != "" { result = append(result, p) }
	}
	return result
}
