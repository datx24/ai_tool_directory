package services

import (
	"errors"

	"github.com/ai-tools-directory/internal/models"
	"gorm.io/gorm"
)

// CategoryService handles category business logic.
type CategoryService struct {
	db *gorm.DB
}

// NewCategoryService creates a new CategoryService.
func NewCategoryService(db *gorm.DB) *CategoryService {
	return &CategoryService{db: db}
}

// GetAllCategories returns all categories with published tool counts.
func (s *CategoryService) GetAllCategories() ([]models.Category, error) {
	var categories []models.Category
	err := s.db.Order("sort_order ASC").Find(&categories).Error
	if err != nil {
		return nil, err
	}

	// Get tool counts for each category
	for i := range categories {
		var count int64
		s.db.Model(&models.AiTool{}).
			Where("category_id = ? AND status = ?", categories[i].ID, models.StatusPublished).
			Count(&count)
		categories[i].ToolCount = int(count)
	}

	return categories, nil
}

// GetCategoryBySlug returns a category by slug.
func (s *CategoryService) GetCategoryBySlug(slug string) (*models.Category, error) {
	var category models.Category
	err := s.db.Where("slug = ?", slug).First(&category).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &category, nil
}

// GetCategoryByID returns a category by ID.
func (s *CategoryService) GetCategoryByID(id string) (*models.Category, error) {
	var category models.Category
	err := s.db.First(&category, "id = ?", id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &category, nil
}

// CreateCategory creates a new category.
func (s *CategoryService) CreateCategory(cat *models.Category) error {
	return s.db.Create(cat).Error
}

// UpdateCategory updates a category.
func (s *CategoryService) UpdateCategory(id string, data map[string]interface{}) error {
	return s.db.Model(&models.Category{}).Where("id = ?", id).Updates(data).Error
}

// DeleteCategory deletes a category only if no tools reference it.
func (s *CategoryService) DeleteCategory(id string) error {
	var count int64
	s.db.Model(&models.AiTool{}).Where("category_id = ?", id).Count(&count)
	if count > 0 {
		return errors.New("cannot delete category with existing tools. Move or delete tools first")
	}
	return s.db.Delete(&models.Category{}, "id = ?", id).Error
}
