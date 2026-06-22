package services

import (
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"time"

	"github.com/ai-tools-directory/internal/config"
	"github.com/ai-tools-directory/internal/models"
	slugify "github.com/gosimple/slug"
	"gorm.io/gorm"
)

// GitHubImportService handles importing AI tools from GitHub topic search.
type GitHubImportService struct {
	db     *gorm.DB
	cfg    *config.CrawlerConfig
	client *http.Client
}

func NewGitHubImportService(db *gorm.DB, cfg *config.CrawlerConfig) *GitHubImportService {
	return &GitHubImportService{
		db:  db,
		cfg: cfg,
		client: &http.Client{
			Timeout: time.Duration(cfg.TimeoutSeconds) * time.Second,
		},
	}
}

// GitHubRepo represents a GitHub repository from the search API.
type GitHubRepo struct {
	Name        string   `json:"name"`
	FullName    string   `json:"full_name"`
	Owner       string   `json:"-"`
	Description string   `json:"description"`
	HTMLURL     string   `json:"html_url"`
	Homepage    string   `json:"homepage"`
	Stars       int      `json:"stargazers_count"`
	Forks       int      `json:"forks_count"`
	Topics      []string `json:"topics"`
	License     string   `json:"-"`
	Language    string   `json:"language"`
	PushedAt    string   `json:"pushed_at"`
}

// SearchByTopics searches GitHub repos by topic tags.
func (s *GitHubImportService) SearchByTopics(topics []string, minStars int, createdBy string) (*models.CrawlJob, error) {
	searchCfg, _ := json.Marshal(map[string]interface{}{
		"topics":    topics,
		"min_stars": minStars,
	})
	cfgStr := string(searchCfg)

	job := &models.CrawlJob{
		SourceType:   models.SourceGitHub,
		SourceURL:    "github://topic-search",
		Status:       models.CrawlRunning,
		CreatedBy:    createdBy,
		SearchConfig: &cfgStr,
	}
	now := time.Now()
	job.StartedAt = &now
	if err := s.db.Create(job).Error; err != nil {
		return nil, err
	}

	go s.runTopicSearch(job, topics, minStars)
	return job, nil
}

func (s *GitHubImportService) runTopicSearch(job *models.CrawlJob, topics []string, minStars int) {
	totalCreated := 0
	var lastErr error

	for _, topic := range topics {
		repos, err := s.searchTopic(topic, minStars)
		if err != nil {
			log.Printf("[GitHub] Error searching topic %s: %v", topic, err)
			lastErr = err
			continue
		}

		for _, repo := range repos {
			if err := s.createPendingFromRepo(job, repo); err == nil {
				totalCreated++
			}
		}

		// Rate limit between topics
		time.Sleep(time.Duration(s.cfg.RateLimitMs) * time.Millisecond)
	}

	finished := time.Now()
	updates := map[string]interface{}{
		"finished_at":  finished,
		"result_count": totalCreated,
	}
	if lastErr != nil && totalCreated == 0 {
		errMsg := lastErr.Error()
		updates["status"] = models.CrawlFailed
		updates["error_message"] = errMsg
	} else {
		updates["status"] = models.CrawlSucceeded
	}
	s.db.Model(job).Updates(updates)
}

func (s *GitHubImportService) searchTopic(topic string, minStars int) ([]GitHubRepo, error) {
	if minStars < 10 {
		minStars = 100
	}
	apiURL := fmt.Sprintf(
		"https://api.github.com/search/repositories?q=topic:%s+stars:>=%d&sort=stars&order=desc&per_page=30",
		topic, minStars,
	)

	req, _ := http.NewRequest("GET", apiURL, nil)
	req.Header.Set("Accept", "application/vnd.github.v3+json")
	req.Header.Set("User-Agent", "AIToolsDirectory/1.0")
	if s.cfg.GitHubToken != "" {
		req.Header.Set("Authorization", "Bearer "+s.cfg.GitHubToken)
	}

	resp, err := s.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("GitHub API error: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 1024))
		return nil, fmt.Errorf("GitHub API %d: %s", resp.StatusCode, string(body))
	}

	bodyBytes, _ := io.ReadAll(io.LimitReader(resp.Body, 2*1024*1024))

	var result struct {
		Items []struct {
			Name        string   `json:"name"`
			FullName    string   `json:"full_name"`
			Description string   `json:"description"`
			HTMLURL     string   `json:"html_url"`
			Homepage    string   `json:"homepage"`
			Stars       int      `json:"stargazers_count"`
			Forks       int      `json:"forks_count"`
			Topics      []string `json:"topics"`
			Language    string   `json:"language"`
			PushedAt    string   `json:"pushed_at"`
			Owner       struct {
				Login string `json:"login"`
			} `json:"owner"`
			License *struct {
				Name string `json:"name"`
			} `json:"license"`
		} `json:"items"`
	}

	if err := json.Unmarshal(bodyBytes, &result); err != nil {
		return nil, fmt.Errorf("parse GitHub response: %w", err)
	}

	var repos []GitHubRepo
	for _, item := range result.Items {
		license := ""
		if item.License != nil {
			license = item.License.Name
		}
		repos = append(repos, GitHubRepo{
			Name: item.Name, FullName: item.FullName, Owner: item.Owner.Login,
			Description: item.Description, HTMLURL: item.HTMLURL,
			Homepage: item.Homepage, Stars: item.Stars, Forks: item.Forks,
			Topics: item.Topics, License: license, Language: item.Language,
			PushedAt: item.PushedAt,
		})
	}
	return repos, nil
}

func (s *GitHubImportService) createPendingFromRepo(job *models.CrawlJob, repo GitHubRepo) error {
	if repo.Name == "" {
		return fmt.Errorf("no name")
	}

	detectedSlug := slugify.Make(repo.Name)
	websiteURL := repo.Homepage
	if websiteURL == "" {
		websiteURL = repo.HTMLURL
	}

	// Duplicate check
	var existing models.PendingTool
	if err := s.db.Where("detected_slug = ? AND status = ?", detectedSlug, models.PendingReview).First(&existing).Error; err == nil {
		return nil
	}

	var duplicateID *string
	var existingTool models.AiTool
	if err := s.db.Where("slug = ? OR website_url = ?", detectedSlug, websiteURL).First(&existingTool).Error; err == nil {
		duplicateID = &existingTool.ID
	}

	// Save snapshot
	rawData, _ := json.Marshal(repo)
	hash := fmt.Sprintf("%x", sha256.Sum256(rawData))
	metaJSON, _ := json.Marshal(map[string]interface{}{
		"owner":       repo.Owner,
		"stars":       repo.Stars,
		"forks":       repo.Forks,
		"license":     repo.License,
		"language":    repo.Language,
		"pushed_at":   repo.PushedAt,
		"topics":      repo.Topics,
		"repo_url":    repo.HTMLURL,
		"homepage":    repo.Homepage,
	})
	metaStr := string(metaJSON)
	rawStr := string(rawData)

	snapshot := &models.CrawlSnapshot{
		CrawlJobID:     job.ID,
		SourceURL:      repo.HTMLURL,
		RawTitle:       strPtr(repo.FullName),
		RawDescription: strPtr(repo.Description),
		RawContent:     &rawStr,
		RawMetadata:    &metaStr,
		HTTPStatus:     200,
		FetchedAt:      time.Now(),
		ContentHash:    hash,
	}
	s.db.Create(snapshot)

	pending := &models.PendingTool{
		CrawlJobID:           &job.ID,
		SourceURL:            repo.HTMLURL,
		DetectedName:         repo.Name,
		DetectedSlug:         detectedSlug,
		DetectedTagline:      strPtr(fmt.Sprintf("⭐ %d stars • %s", repo.Stars, repo.Language)),
		DetectedDescription:  strPtr(repo.Description),
		DetectedWebsiteURL:   strPtr(websiteURL),
		DetectedCategories:   repo.Topics,
		DuplicateCandidateID: duplicateID,
		ConfidenceScore:      70.0,
		Status:               models.PendingReview,
	}
	if repo.Stars > 1000 {
		pending.ConfidenceScore = 85.0
	}
	return s.db.Create(pending).Error
}
