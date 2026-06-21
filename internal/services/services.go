// Package services contains business logic for all application domains.
package services

import "gorm.io/gorm"

// Services holds all service instances.
type Services struct {
	Tool       *ToolService
	Category   *CategoryService
	Auth       *AuthService
	Review     *ReviewService
	Comparison *ComparisonService
	Blog       *BlogService
	Ad         *AdService
	Analytics  *AnalyticsService
}

// NewServices creates all service instances with the given database connection.
func NewServices(db *gorm.DB) *Services {
	toolSvc := NewToolService(db)
	return &Services{
		Tool:       toolSvc,
		Category:   NewCategoryService(db),
		Auth:       NewAuthService(db),
		Review:     NewReviewService(db, toolSvc),
		Comparison: NewComparisonService(db),
		Blog:       NewBlogService(db),
		Ad:         NewAdService(db),
		Analytics:  NewAnalyticsService(db),
	}
}
