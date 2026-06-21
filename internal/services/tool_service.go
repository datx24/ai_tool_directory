package services

import (
	"math"
	"strings"

	"github.com/ai-tools-directory/internal/models"
	"gorm.io/gorm"
)

// ToolService handles AI tool business logic.
type ToolService struct {
	db *gorm.DB
}

// NewToolService creates a new ToolService.
func NewToolService(db *gorm.DB) *ToolService {
	return &ToolService{db: db}
}

// ToolFilter holds filter options for tool queries.
type ToolFilter struct {
	Page        int
	Limit       int
	Category    string
	PricingType string
	Search      string
	Sort        string
	MinRating   float64
	Status      string // for admin
}

// ToolListResult holds paginated tool results.
type ToolListResult struct {
	Tools []models.AiTool
	Total int64
}

// GetTools returns published tools with filters, search, sort, and pagination.
func (s *ToolService) GetTools(f ToolFilter) (*ToolListResult, error) {
	if f.Page < 1 {
		f.Page = 1
	}
	if f.Limit < 1 {
		f.Limit = 12
	}

	query := s.db.Model(&models.AiTool{}).Where("ai_tools.status = ?", models.StatusPublished)

	if f.Category != "" {
		query = query.Joins("JOIN categories ON categories.id = ai_tools.category_id").
			Where("categories.slug = ?", f.Category)
	}
	if f.PricingType != "" {
		query = query.Where("ai_tools.pricing_type = ?", f.PricingType)
	}
	if f.MinRating > 0 {
		query = query.Where("ai_tools.rating_average >= ?", f.MinRating)
	}
	if f.Search != "" {
		searchLower := strings.ToLower(f.Search)
		query = query.Where(
			"(LOWER(ai_tools.name) LIKE ? OR LOWER(ai_tools.short_description) LIKE ? OR ? = ANY(ai_tools.tags))",
			"%"+searchLower+"%", "%"+searchLower+"%", searchLower,
		)
	}

	// Count
	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, err
	}

	// Sort
	switch f.Sort {
	case "newest":
		query = query.Order("ai_tools.created_at DESC")
	case "rating":
		query = query.Order("ai_tools.rating_average DESC")
	case "price_low":
		query = query.Order("ai_tools.starting_price ASC NULLS LAST")
	case "price_high":
		query = query.Order("ai_tools.starting_price DESC NULLS LAST")
	case "name":
		query = query.Order("ai_tools.name ASC")
	default: // popular
		query = query.Order("ai_tools.is_featured DESC, ai_tools.view_count DESC")
	}

	offset := (f.Page - 1) * f.Limit
	var tools []models.AiTool
	if err := query.Preload("Category").Offset(offset).Limit(f.Limit).Find(&tools).Error; err != nil {
		return nil, err
	}

	return &ToolListResult{Tools: tools, Total: total}, nil
}

// GetToolBySlug returns a single tool by slug with relations.
func (s *ToolService) GetToolBySlug(slug string) (*models.AiTool, error) {
	var tool models.AiTool
	err := s.db.
		Preload("Category").
		Preload("PricingPlans", func(db *gorm.DB) *gorm.DB {
			return db.Order("price ASC")
		}).
		Preload("Reviews", func(db *gorm.DB) *gorm.DB {
			return db.Where("status = ?", models.ReviewApproved).
				Order("created_at DESC").Limit(10)
		}).
		Preload("Reviews.User").
		Where("slug = ?", slug).
		First(&tool).Error
	if err != nil {
		return nil, err
	}
	return &tool, nil
}

// GetToolByID returns a tool by ID (for admin).
func (s *ToolService) GetToolByID(id string) (*models.AiTool, error) {
	var tool models.AiTool
	err := s.db.
		Preload("Category").
		Preload("PricingPlans", func(db *gorm.DB) *gorm.DB {
			return db.Order("price ASC")
		}).
		First(&tool, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &tool, nil
}

// GetFeaturedTools returns featured published tools.
func (s *ToolService) GetFeaturedTools(limit int) ([]models.AiTool, error) {
	var tools []models.AiTool
	err := s.db.
		Preload("Category").
		Where("status = ? AND is_featured = ?", models.StatusPublished, true).
		Order("view_count DESC").
		Limit(limit).
		Find(&tools).Error
	return tools, err
}

// GetLatestTools returns the latest published tools.
func (s *ToolService) GetLatestTools(limit int) ([]models.AiTool, error) {
	var tools []models.AiTool
	err := s.db.
		Preload("Category").
		Where("status = ?", models.StatusPublished).
		Order("created_at DESC").
		Limit(limit).
		Find(&tools).Error
	return tools, err
}

// GetAlternatives returns alternative tools in the same category.
func (s *ToolService) GetAlternatives(tool *models.AiTool, limit int) ([]models.AiTool, error) {
	var tools []models.AiTool
	err := s.db.
		Preload("Category").
		Where("status = ? AND category_id = ? AND id != ?", models.StatusPublished, tool.CategoryID, tool.ID).
		Order("rating_average DESC").
		Limit(limit).
		Find(&tools).Error
	return tools, err
}

// IncrementViews increments the view count for a tool.
func (s *ToolService) IncrementViews(toolID string) error {
	return s.db.Model(&models.AiTool{}).Where("id = ?", toolID).
		UpdateColumn("view_count", gorm.Expr("view_count + 1")).Error
}

// CreateTool creates a tool with optional pricing plans in a transaction.
func (s *ToolService) CreateTool(tool *models.AiTool, plans []models.PricingPlan) error {
	return s.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(tool).Error; err != nil {
			return err
		}
		for i := range plans {
			plans[i].ToolID = tool.ID
		}
		if len(plans) > 0 {
			if err := tx.Create(&plans).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

// UpdateTool updates a tool.
func (s *ToolService) UpdateTool(id string, data map[string]interface{}) error {
	return s.db.Model(&models.AiTool{}).Where("id = ?", id).Updates(data).Error
}

// DeleteTool deletes a tool.
func (s *ToolService) DeleteTool(id string) error {
	return s.db.Delete(&models.AiTool{}, "id = ?", id).Error
}

// RecalculateRating recalculates the average rating for a tool.
func (s *ToolService) RecalculateRating(toolID string) error {
	var result struct {
		Avg   float64
		Count int64
	}
	err := s.db.Model(&models.Review{}).
		Where("tool_id = ? AND status = ?", toolID, models.ReviewApproved).
		Select("COALESCE(AVG(rating), 0) as avg, COUNT(*) as count").
		Scan(&result).Error
	if err != nil {
		return err
	}

	// Round to 2 decimal places
	avg := math.Round(result.Avg*100) / 100

	return s.db.Model(&models.AiTool{}).Where("id = ?", toolID).
		Updates(map[string]interface{}{
			"rating_average": avg,
			"rating_count":   result.Count,
		}).Error
}

// GetAllToolsAdmin returns all tools for admin with filters.
func (s *ToolService) GetAllToolsAdmin(f ToolFilter) (*ToolListResult, error) {
	if f.Page < 1 {
		f.Page = 1
	}
	if f.Limit < 1 {
		f.Limit = 20
	}

	query := s.db.Model(&models.AiTool{})
	if f.Status != "" {
		query = query.Where("status = ?", f.Status)
	}
	if f.Search != "" {
		query = query.Where("LOWER(name) LIKE ?", "%"+strings.ToLower(f.Search)+"%")
	}

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, err
	}

	offset := (f.Page - 1) * f.Limit
	var tools []models.AiTool
	if err := query.Preload("Category").
		Order("updated_at DESC").
		Offset(offset).Limit(f.Limit).
		Find(&tools).Error; err != nil {
		return nil, err
	}

	return &ToolListResult{Tools: tools, Total: total}, nil
}
