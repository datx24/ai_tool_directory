package services

import (
	"crypto/sha256"
	"encoding/xml"
	"fmt"
	"io"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/ai-tools-directory/internal/config"
	"github.com/ai-tools-directory/internal/models"
	"gorm.io/gorm"
)

// RSSImportService handles fetching RSS/changelog feeds for tools.
type RSSImportService struct {
	db     *gorm.DB
	cfg    *config.CrawlerConfig
	client *http.Client
}

func NewRSSImportService(db *gorm.DB, cfg *config.CrawlerConfig) *RSSImportService {
	return &RSSImportService{
		db:  db,
		cfg: cfg,
		client: &http.Client{
			Timeout: time.Duration(cfg.TimeoutSeconds) * time.Second,
		},
	}
}

// rssFeed and rssItem for XML parsing.
type rssFeed struct {
	XMLName xml.Name  `xml:"rss"`
	Channel rssChannel `xml:"channel"`
}
type rssChannel struct {
	Title string    `xml:"title"`
	Items []rssItem `xml:"item"`
}
type rssItem struct {
	Title       string `xml:"title"`
	Link        string `xml:"link"`
	Description string `xml:"description"`
	PubDate     string `xml:"pubDate"`
	GUID        string `xml:"guid"`
}

// atomFeed for Atom format.
type atomFeed struct {
	XMLName xml.Name    `xml:"feed"`
	Title   string      `xml:"title"`
	Entries []atomEntry `xml:"entry"`
}
type atomEntry struct {
	Title     string `xml:"title"`
	Link      struct {
		Href string `xml:"href,attr"`
	} `xml:"link"`
	Summary   string `xml:"summary"`
	Content   string `xml:"content"`
	Published string `xml:"published"`
	Updated   string `xml:"updated"`
	ID        string `xml:"id"`
}

// FetchRSSForTool fetches an RSS feed and stores new updates for the tool.
func (s *RSSImportService) FetchRSSForTool(toolID, feedURL string) (int, error) {
	req, err := http.NewRequest("GET", feedURL, nil)
	if err != nil {
		return 0, fmt.Errorf("invalid feed URL: %w", err)
	}
	req.Header.Set("User-Agent", "AIToolsDirectory/1.0")
	req.Header.Set("Accept", "application/rss+xml, application/atom+xml, application/xml, text/xml")

	resp, err := s.client.Do(req)
	if err != nil {
		return 0, fmt.Errorf("fetch RSS failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		return 0, fmt.Errorf("RSS returned status %d", resp.StatusCode)
	}

	body, err := io.ReadAll(io.LimitReader(resp.Body, 2*1024*1024))
	if err != nil {
		return 0, fmt.Errorf("read RSS body: %w", err)
	}

	// Try RSS format first, then Atom
	items, err := s.parseRSS(body)
	if err != nil || len(items) == 0 {
		items, err = s.parseAtom(body)
		if err != nil {
			return 0, fmt.Errorf("parse feed: %w", err)
		}
	}

	created := 0
	for _, item := range items {
		hash := fmt.Sprintf("%x", sha256.Sum256([]byte(item.Title+item.Link)))

		// Check if update already exists
		var existing models.ToolUpdate
		if err := s.db.Where("content_hash = ? AND tool_id = ?", hash, toolID).First(&existing).Error; err == nil {
			continue
		}

		pubTime := parseFlexibleTime(item.PubDate)
		contentSnippet := truncateStr(stripHTML(item.Description), 500)

		update := &models.ToolUpdate{
			ToolID:      toolID,
			Title:       truncateStr(item.Title, 500),
			Content:     strPtr(contentSnippet),
			URL:         strPtr(item.Link),
			PublishedAt: pubTime,
			ContentHash: hash,
			IsReviewed:  false,
		}
		if err := s.db.Create(update).Error; err == nil {
			created++
		}
	}

	// Update the data source last checked time
	s.db.Model(&models.DataSource{}).
		Where("tool_id = ? AND source_url = ?", toolID, feedURL).
		Updates(map[string]interface{}{
			"last_checked_at":   time.Now(),
			"last_content_hash": fmt.Sprintf("%x", sha256.Sum256(body)),
			"status":            models.DataSourceActive,
		})

	return created, nil
}

// FetchAllRSSFeeds fetches all active RSS data sources.
func (s *RSSImportService) FetchAllRSSFeeds() (int, int, error) {
	var sources []models.DataSource
	s.db.Where("source_type = ? AND status = ?", models.SourceRSS, models.DataSourceActive).Find(&sources)

	totalCreated := 0
	errors := 0
	for _, src := range sources {
		created, err := s.FetchRSSForTool(src.ToolID, src.SourceURL)
		if err != nil {
			log.Printf("[RSS] Error fetching %s: %v", src.SourceURL, err)
			s.db.Model(&src).Update("status", models.DataSourceError)
			errors++
			continue
		}
		totalCreated += created
		time.Sleep(time.Duration(s.cfg.RateLimitMs) * time.Millisecond)
	}
	return totalCreated, errors, nil
}

type feedItem struct {
	Title       string
	Link        string
	Description string
	PubDate     string
}

func (s *RSSImportService) parseRSS(body []byte) ([]feedItem, error) {
	var feed rssFeed
	if err := xml.Unmarshal(body, &feed); err != nil {
		return nil, err
	}
	var items []feedItem
	for _, item := range feed.Channel.Items {
		items = append(items, feedItem{
			Title: item.Title, Link: item.Link,
			Description: item.Description, PubDate: item.PubDate,
		})
	}
	return items, nil
}

func (s *RSSImportService) parseAtom(body []byte) ([]feedItem, error) {
	var feed atomFeed
	if err := xml.Unmarshal(body, &feed); err != nil {
		return nil, err
	}
	var items []feedItem
	for _, entry := range feed.Entries {
		desc := entry.Summary
		if desc == "" {
			desc = entry.Content
		}
		pubDate := entry.Published
		if pubDate == "" {
			pubDate = entry.Updated
		}
		items = append(items, feedItem{
			Title: entry.Title, Link: entry.Link.Href,
			Description: desc, PubDate: pubDate,
		})
	}
	return items, nil
}

func parseFlexibleTime(s string) time.Time {
	formats := []string{
		time.RFC1123Z, time.RFC1123, time.RFC3339,
		"Mon, 02 Jan 2006 15:04:05 MST",
		"2006-01-02T15:04:05Z",
		"2006-01-02",
	}
	for _, f := range formats {
		if t, err := time.Parse(f, s); err == nil {
			return t
		}
	}
	return time.Now()
}

func stripHTML(s string) string {
	var result strings.Builder
	inTag := false
	for _, r := range s {
		if r == '<' {
			inTag = true
			continue
		}
		if r == '>' {
			inTag = false
			continue
		}
		if !inTag {
			result.WriteRune(r)
		}
	}
	return strings.TrimSpace(result.String())
}
