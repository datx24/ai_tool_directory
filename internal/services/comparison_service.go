package services

import (
	"github.com/ai-tools-directory/internal/models"
	"gorm.io/gorm"
)

type ComparisonService struct {
	db *gorm.DB
}

func NewComparisonService(db *gorm.DB) *ComparisonService {
	return &ComparisonService{db: db}
}

type ComparisonListResult struct {
	Comparisons []models.Comparison
	Total       int64
}

func (s *ComparisonService) GetPublishedComparisons(limit int) ([]models.Comparison, error) {
	var comparisons []models.Comparison
	err := s.db.Preload("Tools", func(db *gorm.DB) *gorm.DB { return db.Order("sort_order ASC") }).
		Preload("Tools.Tool").Preload("Tools.Tool.Category").
		Where("status = ?", models.StatusPublished).Order("created_at DESC").Limit(limit).Find(&comparisons).Error
	return comparisons, err
}

func (s *ComparisonService) GetComparisonBySlug(slug string) (*models.Comparison, error) {
	var c models.Comparison
	err := s.db.Preload("Tools", func(db *gorm.DB) *gorm.DB { return db.Order("sort_order ASC") }).
		Preload("Tools.Tool").Preload("Tools.Tool.Category").
		Preload("Tools.Tool.PricingPlans", func(db *gorm.DB) *gorm.DB { return db.Order("price ASC") }).
		Where("slug = ?", slug).First(&c).Error
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func (s *ComparisonService) GetComparisonByID(id string) (*models.Comparison, error) {
	var c models.Comparison
	err := s.db.Preload("Tools", func(db *gorm.DB) *gorm.DB { return db.Order("sort_order ASC") }).
		Preload("Tools.Tool").First(&c, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func (s *ComparisonService) GetAllComparisons(page, limit int) (*ComparisonListResult, error) {
	if page < 1 { page = 1 }
	if limit < 1 { limit = 20 }
	var total int64
	s.db.Model(&models.Comparison{}).Count(&total)
	offset := (page - 1) * limit
	var comparisons []models.Comparison
	err := s.db.Preload("Tools", func(db *gorm.DB) *gorm.DB { return db.Order("sort_order ASC") }).
		Preload("Tools.Tool").Order("updated_at DESC").Offset(offset).Limit(limit).Find(&comparisons).Error
	return &ComparisonListResult{Comparisons: comparisons, Total: total}, err
}

func (s *ComparisonService) CreateComparison(comp *models.Comparison, toolIDs []string) error {
	return s.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(comp).Error; err != nil { return err }
		for i, tid := range toolIDs {
			ct := models.ComparisonTool{ComparisonID: comp.ID, ToolID: tid, SortOrder: i}
			if err := tx.Create(&ct).Error; err != nil { return err }
		}
		return nil
	})
}

func (s *ComparisonService) UpdateComparison(id string, data map[string]interface{}, toolIDs []string) error {
	return s.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&models.Comparison{}).Where("id = ?", id).Updates(data).Error; err != nil { return err }
		if toolIDs != nil {
			tx.Where("comparison_id = ?", id).Delete(&models.ComparisonTool{})
			for i, tid := range toolIDs {
				ct := models.ComparisonTool{ComparisonID: id, ToolID: tid, SortOrder: i}
				if err := tx.Create(&ct).Error; err != nil { return err }
			}
		}
		return nil
	})
}

func (s *ComparisonService) DeleteComparison(id string) error {
	return s.db.Delete(&models.Comparison{}, "id = ?", id).Error
}
