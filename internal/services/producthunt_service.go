package services

import (
	"bytes"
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

// ProductHuntService handles importing tools from Product Hunt GraphQL API.
type ProductHuntService struct {
	db     *gorm.DB
	cfg    *config.CrawlerConfig
	client *http.Client
}

func NewProductHuntService(db *gorm.DB, cfg *config.CrawlerConfig) *ProductHuntService {
	return &ProductHuntService{
		db:  db,
		cfg: cfg,
		client: &http.Client{
			Timeout: time.Duration(cfg.TimeoutSeconds) * time.Second,
		},
	}
}

// ProductHuntPost represents a Product Hunt post from GraphQL API.
type ProductHuntPost struct {
	ID          string   `json:"id"`
	Name        string   `json:"name"`
	Tagline     string   `json:"tagline"`
	Description string   `json:"description"`
	URL         string   `json:"url"`
	Website     string   `json:"website"`
	VotesCount  int      `json:"votesCount"`
	CommentsCount int    `json:"commentsCount"`
	CreatedAt   string   `json:"createdAt"`
	Topics      []string `json:"-"`
	Thumbnail   string   `json:"-"`
}

const phGraphQLEndpoint = "https://api.producthunt.com/v2/api/graphql"

// SearchByTopics searches Product Hunt for posts matching AI-related topics.
func (s *ProductHuntService) SearchByTopics(topics []string, createdBy string) (*models.CrawlJob, error) {
	if s.cfg.ProductHuntToken == "" {
		return nil, fmt.Errorf("PRODUCTHUNT_TOKEN not configured")
	}

	searchCfg, _ := json.Marshal(map[string]interface{}{"topics": topics})
	cfgStr := string(searchCfg)

	job := &models.CrawlJob{
		SourceType:   models.SourceProductHunt,
		SourceURL:    "producthunt://search",
		Status:       models.CrawlRunning,
		CreatedBy:    createdBy,
		SearchConfig: &cfgStr,
	}
	now := time.Now()
	job.StartedAt = &now
	if err := s.db.Create(job).Error; err != nil {
		return nil, err
	}

	go s.runImport(job, topics)
	return job, nil
}

func (s *ProductHuntService) runImport(job *models.CrawlJob, topics []string) {
	totalCreated := 0
	var lastErr error

	for _, topic := range topics {
		posts, err := s.fetchTopic(topic)
		if err != nil {
			log.Printf("[ProductHunt] Error fetching topic %s: %v", topic, err)
			lastErr = err
			continue
		}

		for _, post := range posts {
			if err := s.createPendingFromPost(job, post); err == nil {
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

func (s *ProductHuntService) fetchTopic(topic string) ([]ProductHuntPost, error) {
	query := fmt.Sprintf(`{
		posts(topic: "%s", first: 20, order: VOTES) {
			edges {
				node {
					id
					name
					tagline
					description
					url
					website
					votesCount
					commentsCount
					createdAt
					thumbnail { url }
					topics { edges { node { name } } }
				}
			}
		}
	}`, topic)

	body, _ := json.Marshal(map[string]string{"query": query})
	req, err := http.NewRequest("POST", phGraphQLEndpoint, bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+s.cfg.ProductHuntToken)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")

	resp, err := s.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("PH API request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("PH API returned %d", resp.StatusCode)
	}

	respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 2*1024*1024))

	var result struct {
		Data struct {
			Posts struct {
				Edges []struct {
					Node struct {
						ID            string `json:"id"`
						Name          string `json:"name"`
						Tagline       string `json:"tagline"`
						Description   string `json:"description"`
						URL           string `json:"url"`
						Website       string `json:"website"`
						VotesCount    int    `json:"votesCount"`
						CommentsCount int    `json:"commentsCount"`
						CreatedAt     string `json:"createdAt"`
						Thumbnail     struct {
							URL string `json:"url"`
						} `json:"thumbnail"`
						Topics struct {
							Edges []struct {
								Node struct {
									Name string `json:"name"`
								} `json:"node"`
							} `json:"edges"`
						} `json:"topics"`
					} `json:"node"`
				} `json:"edges"`
			} `json:"posts"`
		} `json:"data"`
	}

	if err := json.Unmarshal(respBody, &result); err != nil {
		return nil, fmt.Errorf("parse PH response: %w", err)
	}

	var posts []ProductHuntPost
	for _, edge := range result.Data.Posts.Edges {
		n := edge.Node
		var topicNames []string
		for _, te := range n.Topics.Edges {
			topicNames = append(topicNames, te.Node.Name)
		}
		posts = append(posts, ProductHuntPost{
			ID: n.ID, Name: n.Name, Tagline: n.Tagline,
			Description: n.Description, URL: n.URL, Website: n.Website,
			VotesCount: n.VotesCount, CommentsCount: n.CommentsCount,
			CreatedAt: n.CreatedAt, Topics: topicNames,
			Thumbnail: n.Thumbnail.URL,
		})
	}
	return posts, nil
}

func (s *ProductHuntService) createPendingFromPost(job *models.CrawlJob, post ProductHuntPost) error {
	if post.Name == "" {
		return fmt.Errorf("no name")
	}

	detectedSlug := slugify.Make(post.Name)
	websiteURL := post.Website
	if websiteURL == "" {
		websiteURL = post.URL
	}

	// Duplicate check
	var existing models.PendingTool
	if err := s.db.Where("detected_slug = ? AND status = ?", detectedSlug, models.PendingReview).First(&existing).Error; err == nil {
		return nil // already pending
	}

	var duplicateID *string
	var existingTool models.AiTool
	if err := s.db.Where("slug = ? OR website_url = ?", detectedSlug, websiteURL).First(&existingTool).Error; err == nil {
		duplicateID = &existingTool.ID
	}

	// Save snapshot
	rawData, _ := json.Marshal(post)
	hash := fmt.Sprintf("%x", sha256.Sum256(rawData))
	metaJSON, _ := json.Marshal(map[string]interface{}{
		"votes_count":    post.VotesCount,
		"comments_count": post.CommentsCount,
		"launch_date":    post.CreatedAt,
		"source_url":     post.URL,
		"topics":         post.Topics,
	})
	metaStr := string(metaJSON)
	rawStr := string(rawData)

	snapshot := &models.CrawlSnapshot{
		CrawlJobID:     job.ID,
		SourceURL:      post.URL,
		RawTitle:       strPtr(post.Name),
		RawDescription: strPtr(post.Description),
		RawContent:     &rawStr,
		RawMetadata:    &metaStr,
		HTTPStatus:     200,
		FetchedAt:      time.Now(),
		ContentHash:    hash,
	}
	s.db.Create(snapshot)

	desc := post.Description
	if desc == "" {
		desc = post.Tagline
	}

	pending := &models.PendingTool{
		CrawlJobID:           &job.ID,
		SourceURL:            post.URL,
		DetectedName:         post.Name,
		DetectedSlug:         detectedSlug,
		DetectedTagline:      strPtr(post.Tagline),
		DetectedDescription:  strPtr(desc),
		DetectedWebsiteURL:   strPtr(websiteURL),
		DetectedLogoURL:      strPtr(post.Thumbnail),
		DetectedCategories:   post.Topics,
		DuplicateCandidateID: duplicateID,
		ConfidenceScore:      75.0,
		Status:               models.PendingReview,
	}
	return s.db.Create(pending).Error
}
