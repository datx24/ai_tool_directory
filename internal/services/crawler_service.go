package services

import (
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/ai-tools-directory/internal/models"
	slugify "github.com/gosimple/slug"
	"gorm.io/gorm"
)

// CrawlerService handles web crawling, data extraction, and pending tool creation.
type CrawlerService struct {
	db          *gorm.DB
	client      *http.Client
	rateLimiter *time.Ticker
	mu          sync.Mutex
}

func NewCrawlerService(db *gorm.DB) *CrawlerService {
	return &CrawlerService{
		db: db,
		client: &http.Client{
			Timeout: 15 * time.Second,
			CheckRedirect: func(req *http.Request, via []*http.Request) error {
				if len(via) >= 5 {
					return fmt.Errorf("too many redirects")
				}
				return nil
			},
		},
		rateLimiter: time.NewTicker(2 * time.Second), // max 1 request per 2s
	}
}

const crawlerUserAgent = "AIToolsDirectory/1.0 (+https://aitools.directory/bot)"

// ─── Crawl Job Management ────────────────────────────

// CreateCrawlJob queues a new crawl job.
func (s *CrawlerService) CreateCrawlJob(sourceType models.SourceType, sourceURL, createdBy string) (*models.CrawlJob, error) {
	if sourceURL == "" {
		return nil, fmt.Errorf("source_url is required")
	}
	// Validate URL
	parsed, err := url.ParseRequestURI(sourceURL)
	if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") {
		return nil, fmt.Errorf("invalid URL: must be http or https")
	}

	job := &models.CrawlJob{
		SourceType: sourceType,
		SourceURL:  sourceURL,
		Status:     models.CrawlQueued,
		CreatedBy:  createdBy,
	}
	if err := s.db.Create(job).Error; err != nil {
		return nil, err
	}
	return job, nil
}

// GetCrawlJobs returns paginated crawl jobs.
func (s *CrawlerService) GetCrawlJobs(page, limit int) ([]models.CrawlJob, int64, error) {
	if page < 1 { page = 1 }
	if limit < 1 { limit = 20 }
	var total int64
	s.db.Model(&models.CrawlJob{}).Count(&total)
	var jobs []models.CrawlJob
	err := s.db.Preload("Creator").Order("created_at DESC").
		Offset((page - 1) * limit).Limit(limit).Find(&jobs).Error
	return jobs, total, err
}

// GetCrawlJob returns a single crawl job with snapshots.
func (s *CrawlerService) GetCrawlJob(id string) (*models.CrawlJob, error) {
	var job models.CrawlJob
	err := s.db.Preload("Creator").Preload("Snapshots").First(&job, "id = ?", id).Error
	return &job, err
}

// RunCrawlJob executes a crawl job asynchronously.
func (s *CrawlerService) RunCrawlJob(jobID string) {
	go func() {
		var job models.CrawlJob
		if err := s.db.First(&job, "id = ?", jobID).Error; err != nil {
			log.Printf("[Crawler] Job %s not found: %v", jobID, err)
			return
		}

		now := time.Now()
		s.db.Model(&job).Updates(map[string]interface{}{
			"status":     models.CrawlRunning,
			"started_at": now,
		})

		var crawlErr error
		switch job.SourceType {
		case models.SourceOfficialSite:
			crawlErr = s.crawlOfficialSite(&job)
		case models.SourceProductHunt:
			crawlErr = s.crawlOfficialSite(&job) // same HTML extraction
		case models.SourceGitHub:
			crawlErr = s.crawlGitHub(&job)
		default:
			crawlErr = s.crawlOfficialSite(&job)
		}

		finished := time.Now()
		updates := map[string]interface{}{"finished_at": finished}
		if crawlErr != nil {
			errMsg := crawlErr.Error()
			updates["status"] = models.CrawlFailed
			updates["error_message"] = errMsg
			log.Printf("[Crawler] Job %s failed: %v", jobID, crawlErr)
		} else {
			updates["status"] = models.CrawlSucceeded
		}
		s.db.Model(&job).Updates(updates)
	}()
}

// ─── Website Crawling ────────────────────────────────

func (s *CrawlerService) crawlOfficialSite(job *models.CrawlJob) error {
	// Rate limit
	s.mu.Lock()
	<-s.rateLimiter.C
	s.mu.Unlock()

	// Check robots.txt
	if !s.isAllowedByRobots(job.SourceURL) {
		return fmt.Errorf("blocked by robots.txt")
	}

	req, err := http.NewRequest("GET", job.SourceURL, nil)
	if err != nil {
		return fmt.Errorf("invalid request: %w", err)
	}
	req.Header.Set("User-Agent", crawlerUserAgent)
	req.Header.Set("Accept", "text/html,application/xhtml+xml")
	req.Header.Set("Accept-Language", "en-US,en;q=0.9")

	resp, err := s.client.Do(req)
	if err != nil {
		return fmt.Errorf("fetch failed: %w", err)
	}
	defer resp.Body.Close()

	// Limit body read to 2MB
	bodyBytes, err := io.ReadAll(io.LimitReader(resp.Body, 2*1024*1024))
	if err != nil {
		return fmt.Errorf("read body: %w", err)
	}
	body := string(bodyBytes)

	// Extract metadata
	meta := s.extractMetadata(body, job.SourceURL)

	// Content hash for dedup
	hash := fmt.Sprintf("%x", sha256.Sum256(bodyBytes))

	// Save snapshot
	snapshot := &models.CrawlSnapshot{
		CrawlJobID:     job.ID,
		SourceURL:      job.SourceURL,
		RawTitle:       strPtr(meta.Title),
		RawDescription: strPtr(meta.Description),
		RawContent:     strPtr(truncateStr(body, 50000)),
		HTTPStatus:     resp.StatusCode,
		FetchedAt:      time.Now(),
		ContentHash:    hash,
	}
	metaJSON, _ := json.Marshal(meta)
	metaStr := string(metaJSON)
	snapshot.RawMetadata = &metaStr

	if err := s.db.Create(snapshot).Error; err != nil {
		return fmt.Errorf("save snapshot: %w", err)
	}

	// Create pending tool
	return s.createPendingTool(job, meta, hash)
}

func (s *CrawlerService) crawlGitHub(job *models.CrawlJob) error {
	// Extract owner/repo from GitHub URL
	parsed, _ := url.Parse(job.SourceURL)
	parts := strings.Split(strings.Trim(parsed.Path, "/"), "/")
	if len(parts) < 2 {
		return fmt.Errorf("invalid GitHub URL: need owner/repo")
	}
	apiURL := fmt.Sprintf("https://api.github.com/repos/%s/%s", parts[0], parts[1])

	s.mu.Lock()
	<-s.rateLimiter.C
	s.mu.Unlock()

	req, _ := http.NewRequest("GET", apiURL, nil)
	req.Header.Set("User-Agent", crawlerUserAgent)
	req.Header.Set("Accept", "application/vnd.github.v3+json")

	resp, err := s.client.Do(req)
	if err != nil {
		return fmt.Errorf("GitHub API error: %w", err)
	}
	defer resp.Body.Close()

	bodyBytes, _ := io.ReadAll(io.LimitReader(resp.Body, 1*1024*1024))

	var repo struct {
		Name        string `json:"name"`
		Description string `json:"description"`
		HTMLURL     string `json:"html_url"`
		Homepage    string `json:"homepage"`
		Topics      []string `json:"topics"`
		StarCount   int    `json:"stargazers_count"`
		Language    string `json:"language"`
	}
	if err := json.Unmarshal(bodyBytes, &repo); err != nil {
		return fmt.Errorf("parse GitHub response: %w", err)
	}

	hash := fmt.Sprintf("%x", sha256.Sum256(bodyBytes))

	snapshot := &models.CrawlSnapshot{
		CrawlJobID:     job.ID,
		SourceURL:      apiURL,
		RawTitle:       strPtr(repo.Name),
		RawDescription: strPtr(repo.Description),
		RawContent:     strPtr(string(bodyBytes)),
		HTTPStatus:     resp.StatusCode,
		FetchedAt:      time.Now(),
		ContentHash:    hash,
	}
	metaJSON, _ := json.Marshal(map[string]interface{}{
		"name":        repo.Name,
		"description": repo.Description,
		"homepage":    repo.Homepage,
		"topics":      repo.Topics,
		"stars":       repo.StarCount,
		"language":    repo.Language,
		"html_url":    repo.HTMLURL,
	})
	metaStr := string(metaJSON)
	snapshot.RawMetadata = &metaStr
	s.db.Create(snapshot)

	websiteURL := repo.Homepage
	if websiteURL == "" {
		websiteURL = repo.HTMLURL
	}

	meta := extractedMeta{
		Title:       repo.Name,
		Description: repo.Description,
		OGTitle:     repo.Name,
		OGDesc:      repo.Description,
		Canonical:   websiteURL,
		Tags:        repo.Topics,
	}
	return s.createPendingTool(job, meta, hash)
}

// ─── Metadata Extraction ─────────────────────────────

type extractedMeta struct {
	Title       string   `json:"title"`
	Description string   `json:"description"`
	OGTitle     string   `json:"ogTitle"`
	OGDesc      string   `json:"ogDescription"`
	OGImage     string   `json:"ogImage"`
	Canonical   string   `json:"canonical"`
	H1          string   `json:"h1"`
	PricingText string   `json:"pricingText"`
	Tags        []string `json:"tags"`
}

func (s *CrawlerService) extractMetadata(html, sourceURL string) extractedMeta {
	m := extractedMeta{}
	m.Title = extractTag(html, `<title[^>]*>`, `</title>`)
	m.Description = extractMetaContent(html, "description")
	m.OGTitle = extractMetaProperty(html, "og:title")
	m.OGDesc = extractMetaProperty(html, "og:description")
	m.OGImage = extractMetaProperty(html, "og:image")
	m.Canonical = extractLinkHref(html, "canonical")
	m.H1 = extractTag(html, `<h1[^>]*>`, `</h1>`)

	// Try to detect pricing keywords
	pricingRe := regexp.MustCompile(`(?i)(free|freemium|\$\d+|pricing|per\s*month|/mo|/year|starter|pro\s*plan|enterprise)`)
	matches := pricingRe.FindAllString(html, 5)
	if len(matches) > 0 {
		m.PricingText = strings.Join(matches, ", ")
	}

	if m.Canonical == "" {
		m.Canonical = sourceURL
	}
	return m
}

// ─── Pending Tool Creation ───────────────────────────

func (s *CrawlerService) createPendingTool(job *models.CrawlJob, meta extractedMeta, contentHash string) error {
	name := meta.OGTitle
	if name == "" { name = meta.Title }
	if name == "" { name = meta.H1 }
	name = cleanTitle(name)
	if name == "" {
		return fmt.Errorf("could not detect tool name")
	}

	detectedSlug := slugify.Make(name)

	description := meta.OGDesc
	if description == "" { description = meta.Description }

	websiteURL := meta.Canonical
	if websiteURL == "" { websiteURL = job.SourceURL }

	// Duplicate detection
	var duplicateID *string
	var existingTool models.AiTool
	if err := s.db.Where("slug = ? OR website_url = ?", detectedSlug, websiteURL).First(&existingTool).Error; err == nil {
		duplicateID = &existingTool.ID
	}

	// Also check in pending tools
	var existingPending models.PendingTool
	if err := s.db.Where("source_url = ? AND status = ?", job.SourceURL, models.PendingReview).First(&existingPending).Error; err == nil {
		// Already pending, skip
		return nil
	}

	// Detect pricing type from text
	detectedPricing := detectPricingType(meta.PricingText)

	// Confidence score
	confidence := calculateConfidence(name, description, meta)

	pending := &models.PendingTool{
		CrawlJobID:          &job.ID,
		SourceURL:           job.SourceURL,
		DetectedName:        name,
		DetectedSlug:        detectedSlug,
		DetectedTagline:     strPtr(truncateStr(description, 200)),
		DetectedDescription: strPtr(description),
		DetectedWebsiteURL:  strPtr(websiteURL),
		DetectedLogoURL:     strPtr(meta.OGImage),
		DetectedPricingType: strPtr(detectedPricing),
		DetectedCategories:  meta.Tags,
		ConfidenceScore:     confidence,
		DuplicateCandidateID: duplicateID,
		Status:              models.PendingReview,
	}

	return s.db.Create(pending).Error
}

// ─── Pending Tool CRUD ───────────────────────────────

// GetPendingTools returns paginated pending tools.
func (s *CrawlerService) GetPendingTools(page, limit int, status string) ([]models.PendingTool, int64, error) {
	if page < 1 { page = 1 }
	if limit < 1 { limit = 20 }
	query := s.db.Model(&models.PendingTool{})
	if status != "" {
		query = query.Where("status = ?", status)
	}
	var total int64
	query.Count(&total)
	var tools []models.PendingTool
	err := query.Preload("DuplicateCandidate").Order("created_at DESC").
		Offset((page - 1) * limit).Limit(limit).Find(&tools).Error
	return tools, total, err
}

// GetPendingTool returns a single pending tool.
func (s *CrawlerService) GetPendingTool(id string) (*models.PendingTool, error) {
	var pt models.PendingTool
	err := s.db.Preload("CrawlJob").Preload("DuplicateCandidate").First(&pt, "id = ?", id).Error
	return &pt, err
}

// UpdatePendingTool updates a pending tool's editable fields.
func (s *CrawlerService) UpdatePendingTool(id string, data map[string]interface{}) error {
	return s.db.Model(&models.PendingTool{}).Where("id = ?", id).Updates(data).Error
}

// ApprovePendingTool creates or updates an AiTool from a pending tool.
func (s *CrawlerService) ApprovePendingTool(id, categoryID, reviewerNotes string) (*models.AiTool, error) {
	pt, err := s.GetPendingTool(id)
	if err != nil {
		return nil, fmt.Errorf("pending tool not found")
	}
	if pt.Status == models.PendingApproved {
		return nil, fmt.Errorf("already approved")
	}

	// If duplicate candidate exists, update existing tool instead
	if pt.DuplicateCandidateID != nil && *pt.DuplicateCandidateID != "" {
		updates := map[string]interface{}{
			"updated_at": time.Now(),
		}
		if pt.DetectedDescription != nil {
			updates["short_description"] = *pt.DetectedDescription
		}
		s.db.Model(&models.AiTool{}).Where("id = ?", *pt.DuplicateCandidateID).Updates(updates)

		notes := "Merged with existing tool"
		s.db.Model(pt).Updates(map[string]interface{}{
			"status":         models.PendingApproved,
			"reviewer_notes": notes,
		})
		var tool models.AiTool
		s.db.First(&tool, "id = ?", *pt.DuplicateCandidateID)
		return &tool, nil
	}

	// Create new published tool
	tool := &models.AiTool{
		Name:             pt.DetectedName,
		Slug:             pt.DetectedSlug,
		ShortDescription: pt.DetectedDescription,
		FullDescription:  pt.DetectedDescription,
		LogoURL:          pt.DetectedLogoURL,
		WebsiteURL:       pt.DetectedWebsiteURL,
		PricingType:      parsePricingType(pt.DetectedPricingType),
		StartingPrice:    pt.DetectedStartingPrice,
		CategoryID:       categoryID,
		Tags:             pt.DetectedCategories,
		Pros:             pt.DetectedPros,
		Cons:             pt.DetectedCons,
		UseCases:         pt.DetectedUseCases,
		Status:           models.StatusPublished,
	}

	if err := s.db.Create(tool).Error; err != nil {
		return nil, fmt.Errorf("create tool: %w", err)
	}

	// Create data source link
	s.db.Create(&models.DataSource{
		ToolID:     tool.ID,
		SourceType: models.SourceOfficialSite,
		SourceURL:  pt.SourceURL,
		Status:     models.DataSourceActive,
	})

	// Mark pending as approved
	s.db.Model(pt).Updates(map[string]interface{}{
		"status":         models.PendingApproved,
		"reviewer_notes": reviewerNotes,
	})

	return tool, nil
}

// RejectPendingTool marks a pending tool as rejected.
func (s *CrawlerService) RejectPendingTool(id, reason string) error {
	return s.db.Model(&models.PendingTool{}).Where("id = ?", id).Updates(map[string]interface{}{
		"status":         models.PendingRejected,
		"reviewer_notes": reason,
	}).Error
}

// ─── CSV/JSON Import ─────────────────────────────────

// ImportToolRecord represents a single tool record from CSV/JSON import.
type ImportToolRecord struct {
	Name             string   `json:"name"`
	WebsiteURL       string   `json:"websiteUrl"`
	Description      string   `json:"description"`
	PricingType      string   `json:"pricingType"`
	StartingPrice    float64  `json:"startingPrice"`
	LogoURL          string   `json:"logoUrl"`
	Categories       []string `json:"categories"`
	Tags             []string `json:"tags"`
	Pros             []string `json:"pros"`
	Cons             []string `json:"cons"`
	UseCases         []string `json:"useCases"`
}

// ImportFromRecords creates pending tools from imported records.
func (s *CrawlerService) ImportFromRecords(records []ImportToolRecord, sourceType models.SourceType, createdBy string) (int, int, error) {
	created := 0
	skipped := 0

	job := &models.CrawlJob{
		SourceType: sourceType,
		SourceURL:  fmt.Sprintf("import:%s:%s", sourceType, time.Now().Format("20060102-150405")),
		Status:     models.CrawlRunning,
		CreatedBy:  createdBy,
	}
	now := time.Now()
	job.StartedAt = &now
	s.db.Create(job)

	for _, rec := range records {
		if rec.Name == "" { skipped++; continue }
		detectedSlug := slugify.Make(rec.Name)

		// Duplicate check
		var duplicateID *string
		var existing models.AiTool
		if err := s.db.Where("slug = ? OR website_url = ?", detectedSlug, rec.WebsiteURL).First(&existing).Error; err == nil {
			duplicateID = &existing.ID
		}

		var existingPending models.PendingTool
		if err := s.db.Where("detected_slug = ? AND status = ?", detectedSlug, models.PendingReview).First(&existingPending).Error; err == nil {
			skipped++; continue
		}

		pt := &models.PendingTool{
			CrawlJobID:          &job.ID,
			SourceURL:           rec.WebsiteURL,
			DetectedName:        rec.Name,
			DetectedSlug:        detectedSlug,
			DetectedDescription: strPtr(rec.Description),
			DetectedWebsiteURL:  strPtr(rec.WebsiteURL),
			DetectedLogoURL:     strPtr(rec.LogoURL),
			DetectedPricingType: strPtr(rec.PricingType),
			DetectedCategories:  rec.Categories,
			DetectedPros:        rec.Pros,
			DetectedCons:        rec.Cons,
			DetectedUseCases:    rec.UseCases,
			DuplicateCandidateID: duplicateID,
			ConfidenceScore:     80.0,
			Status:              models.PendingReview,
		}
		if err := s.db.Create(pt).Error; err == nil {
			created++
		} else {
			skipped++
		}
	}

	finished := time.Now()
	s.db.Model(job).Updates(map[string]interface{}{
		"status":      models.CrawlSucceeded,
		"finished_at": finished,
	})

	return created, skipped, nil
}

// ─── Robots.txt Check ────────────────────────────────

func (s *CrawlerService) isAllowedByRobots(targetURL string) bool {
	parsed, err := url.Parse(targetURL)
	if err != nil {
		return false
	}
	robotsURL := fmt.Sprintf("%s://%s/robots.txt", parsed.Scheme, parsed.Host)

	req, _ := http.NewRequest("GET", robotsURL, nil)
	req.Header.Set("User-Agent", crawlerUserAgent)
	resp, err := s.client.Do(req)
	if err != nil || resp.StatusCode != 200 {
		return true // No robots.txt = allowed
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(io.LimitReader(resp.Body, 100*1024))
	content := strings.ToLower(string(body))

	// Simple check: look for "Disallow: /" targeting our user agent or *
	lines := strings.Split(content, "\n")
	inOurBlock := false
	for _, line := range lines {
		line = strings.TrimSpace(line)
		if strings.HasPrefix(line, "user-agent:") {
			agent := strings.TrimSpace(strings.TrimPrefix(line, "user-agent:"))
			inOurBlock = agent == "*" || strings.Contains(agent, "aitoolsdirectory")
		}
		if inOurBlock && strings.HasPrefix(line, "disallow:") {
			path := strings.TrimSpace(strings.TrimPrefix(line, "disallow:"))
			if path == "/" {
				return false
			}
			if path != "" && strings.HasPrefix(parsed.Path, path) {
				return false
			}
		}
	}
	return true
}

// ─── Helpers ─────────────────────────────────────────

func extractTag(html, openPattern, closeTag string) string {
	re := regexp.MustCompile(`(?is)` + openPattern + `(.*?)` + closeTag)
	m := re.FindStringSubmatch(html)
	if len(m) > 1 {
		return cleanHTML(m[1])
	}
	return ""
}

func extractMetaContent(html, name string) string {
	re := regexp.MustCompile(`(?i)<meta[^>]+name=["']` + name + `["'][^>]+content=["']([^"']*)["']`)
	m := re.FindStringSubmatch(html)
	if len(m) > 1 { return strings.TrimSpace(m[1]) }
	// Try reverse order
	re2 := regexp.MustCompile(`(?i)<meta[^>]+content=["']([^"']*)["'][^>]+name=["']` + name + `["']`)
	m2 := re2.FindStringSubmatch(html)
	if len(m2) > 1 { return strings.TrimSpace(m2[1]) }
	return ""
}

func extractMetaProperty(html, prop string) string {
	re := regexp.MustCompile(`(?i)<meta[^>]+property=["']` + prop + `["'][^>]+content=["']([^"']*)["']`)
	m := re.FindStringSubmatch(html)
	if len(m) > 1 { return strings.TrimSpace(m[1]) }
	re2 := regexp.MustCompile(`(?i)<meta[^>]+content=["']([^"']*)["'][^>]+property=["']` + prop + `["']`)
	m2 := re2.FindStringSubmatch(html)
	if len(m2) > 1 { return strings.TrimSpace(m2[1]) }
	return ""
}

func extractLinkHref(html, rel string) string {
	re := regexp.MustCompile(`(?i)<link[^>]+rel=["']` + rel + `["'][^>]+href=["']([^"']*)["']`)
	m := re.FindStringSubmatch(html)
	if len(m) > 1 { return strings.TrimSpace(m[1]) }
	return ""
}

func cleanHTML(s string) string {
	re := regexp.MustCompile(`<[^>]*>`)
	cleaned := re.ReplaceAllString(s, "")
	cleaned = strings.TrimSpace(cleaned)
	cleaned = regexp.MustCompile(`\s+`).ReplaceAllString(cleaned, " ")
	return cleaned
}

func cleanTitle(title string) string {
	// Remove common suffixes like " - Company Name", " | Product"
	for _, sep := range []string{" | ", " - ", " — ", " – "} {
		if idx := strings.Index(title, sep); idx > 0 {
			title = title[:idx]
		}
	}
	return strings.TrimSpace(title)
}

func detectPricingType(text string) string {
	lower := strings.ToLower(text)
	if strings.Contains(lower, "free") && (strings.Contains(lower, "pro") || strings.Contains(lower, "premium") || strings.Contains(lower, "$")) {
		return "FREEMIUM"
	}
	if strings.Contains(lower, "free") {
		return "FREE"
	}
	if strings.Contains(lower, "$") || strings.Contains(lower, "pricing") || strings.Contains(lower, "/mo") {
		return "PAID"
	}
	return "FREE"
}

func calculateConfidence(name, description string, meta extractedMeta) float64 {
	score := 0.0
	if name != "" { score += 30 }
	if description != "" { score += 25 }
	if meta.OGImage != "" { score += 10 }
	if meta.OGTitle != "" { score += 10 }
	if meta.Description != "" { score += 10 }
	if meta.PricingText != "" { score += 10 }
	if len(meta.Tags) > 0 { score += 5 }
	return score
}

func parsePricingType(pt *string) models.PricingType {
	if pt == nil { return models.PricingFree }
	switch strings.ToUpper(*pt) {
	case "FREEMIUM": return models.PricingFreemium
	case "PAID": return models.PricingPaid
	case "FREE_TRIAL": return models.PricingFreeTrial
	default: return models.PricingFree
	}
}

func strPtr(s string) *string {
	if s == "" { return nil }
	return &s
}

func truncateStr(s string, max int) string {
	if len(s) <= max { return s }
	return s[:max]
}

// ─── Data Source Management ──────────────────────────

// GetDataSources returns paginated data sources.
func (s *CrawlerService) GetDataSources(page, limit int) ([]models.DataSource, int64, error) {
	if page < 1 { page = 1 }
	if limit < 1 { limit = 20 }
	var total int64
	s.db.Model(&models.DataSource{}).Count(&total)
	var sources []models.DataSource
	err := s.db.Preload("Tool").Order("created_at DESC").
		Offset((page - 1) * limit).Limit(limit).Find(&sources).Error
	return sources, total, err
}

// GetDataSource returns a single data source.
func (s *CrawlerService) GetDataSource(id string) (*models.DataSource, error) {
	var ds models.DataSource
	err := s.db.Preload("Tool").First(&ds, "id = ?", id).Error
	return &ds, err
}

// CreateDataSource creates a new data source link.
func (s *CrawlerService) CreateDataSource(ds *models.DataSource) error {
	return s.db.Create(ds).Error
}

// UpdateDataSource updates a data source.
func (s *CrawlerService) UpdateDataSource(id string, data map[string]interface{}) error {
	return s.db.Model(&models.DataSource{}).Where("id = ?", id).Updates(data).Error
}

// DeleteDataSource removes a data source.
func (s *CrawlerService) DeleteDataSource(id string) error {
	return s.db.Delete(&models.DataSource{}, "id = ?", id).Error
}

// ─── Tool Updates ────────────────────────────────────

// GetToolUpdates returns updates for a tool.
func (s *CrawlerService) GetToolUpdates(toolID string, limit int) ([]models.ToolUpdate, error) {
	if limit < 1 { limit = 20 }
	var updates []models.ToolUpdate
	err := s.db.Where("tool_id = ?", toolID).Order("published_at DESC").
		Limit(limit).Find(&updates).Error
	return updates, err
}

// GetAllToolUpdates returns all updates paginated.
func (s *CrawlerService) GetAllToolUpdates(page, limit int, reviewed *bool) ([]models.ToolUpdate, int64, error) {
	if page < 1 { page = 1 }
	if limit < 1 { limit = 20 }
	query := s.db.Model(&models.ToolUpdate{})
	if reviewed != nil {
		query = query.Where("is_reviewed = ?", *reviewed)
	}
	var total int64
	query.Count(&total)
	var updates []models.ToolUpdate
	err := query.Preload("Tool").Order("published_at DESC").
		Offset((page - 1) * limit).Limit(limit).Find(&updates).Error
	return updates, total, err
}

// MarkUpdateReviewed marks a tool update as reviewed.
func (s *CrawlerService) MarkUpdateReviewed(id string) error {
	return s.db.Model(&models.ToolUpdate{}).Where("id = ?", id).Update("is_reviewed", true).Error
}

