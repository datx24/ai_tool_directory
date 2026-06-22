// Package services contains business logic for all application domains.
package services

import (
	"github.com/ai-tools-directory/internal/config"
	"gorm.io/gorm"
)

// Services holds all service instances.
type Services struct {
	db          *gorm.DB
	Tool        *ToolService
	Category    *CategoryService
	Auth        *AuthService
	Review      *ReviewService
	Comparison  *ComparisonService
	Blog        *BlogService
	Ad          *AdService
	Analytics   *AnalyticsService
	Crawler     *CrawlerService
	ProductHunt *ProductHuntService
	GitHub      *GitHubImportService
	RSS         *RSSImportService
}

// DB returns the underlying database connection.
func (s *Services) DB() *gorm.DB {
	return s.db
}

// NewServices creates all service instances with the given database connection.
func NewServices(db *gorm.DB) *Services {
	toolSvc := NewToolService(db)
	return &Services{
		db:         db,
		Tool:       toolSvc,
		Category:   NewCategoryService(db),
		Auth:       NewAuthService(db),
		Review:     NewReviewService(db, toolSvc),
		Comparison: NewComparisonService(db),
		Blog:       NewBlogService(db),
		Ad:         NewAdService(db),
		Analytics:  NewAnalyticsService(db),
		Crawler:    NewCrawlerService(db),
	}
}

// InitCrawlerServices initializes services that depend on config (API tokens).
func (s *Services) InitCrawlerServices(cfg *config.CrawlerConfig) {
	s.ProductHunt = NewProductHuntService(s.db, cfg)
	s.GitHub = NewGitHubImportService(s.db, cfg)
	s.RSS = NewRSSImportService(s.db, cfg)
}
