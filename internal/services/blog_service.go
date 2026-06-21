package services

import (
	"strings"
	"time"

	"github.com/ai-tools-directory/internal/models"
	"github.com/russross/blackfriday/v2"
	"gorm.io/gorm"
)

type BlogService struct {
	db *gorm.DB
}

func NewBlogService(db *gorm.DB) *BlogService {
	return &BlogService{db: db}
}

type BlogListResult struct {
	Posts []models.BlogPost
	Total int64
}

func (s *BlogService) GetPublishedPosts(page, limit int) (*BlogListResult, error) {
	if page < 1 { page = 1 }
	if limit < 1 { limit = 10 }
	var total int64
	s.db.Model(&models.BlogPost{}).Where("status = ?", models.StatusPublished).Count(&total)
	offset := (page - 1) * limit
	var posts []models.BlogPost
	err := s.db.Preload("Author").Where("status = ?", models.StatusPublished).
		Order("published_at DESC").Offset(offset).Limit(limit).Find(&posts).Error
	return &BlogListResult{Posts: posts, Total: total}, err
}

func (s *BlogService) GetPostBySlug(slug string) (*models.BlogPost, error) {
	var post models.BlogPost
	err := s.db.Preload("Author").Where("slug = ?", slug).First(&post).Error
	if err != nil { return nil, err }
	if post.Content != "" {
		html := blackfriday.Run([]byte(post.Content))
		post.HTMLContent = string(html)
	}
	return &post, nil
}

func (s *BlogService) GetPostByID(id string) (*models.BlogPost, error) {
	var post models.BlogPost
	err := s.db.Preload("Author").First(&post, "id = ?", id).Error
	if err != nil { return nil, err }
	return &post, nil
}

func (s *BlogService) GetLatestPosts(limit int) ([]models.BlogPost, error) {
	var posts []models.BlogPost
	err := s.db.Preload("Author").Where("status = ?", models.StatusPublished).
		Order("published_at DESC").Limit(limit).Find(&posts).Error
	return posts, err
}

func (s *BlogService) GetAllPosts(page, limit int, status string) (*BlogListResult, error) {
	if page < 1 { page = 1 }
	if limit < 1 { limit = 20 }
	query := s.db.Model(&models.BlogPost{})
	if status != "" { query = query.Where("status = ?", status) }
	var total int64
	query.Count(&total)
	offset := (page - 1) * limit
	var posts []models.BlogPost
	err := query.Preload("Author").Order("updated_at DESC").Offset(offset).Limit(limit).Find(&posts).Error
	return &BlogListResult{Posts: posts, Total: total}, err
}

func (s *BlogService) CreatePost(post *models.BlogPost) error {
	if post.Status == models.StatusPublished && post.PublishedAt == nil {
		now := time.Now()
		post.PublishedAt = &now
	}
	return s.db.Create(post).Error
}

func (s *BlogService) UpdatePost(id string, data map[string]interface{}) error {
	if data["status"] == string(models.StatusPublished) {
		var existing models.BlogPost
		s.db.First(&existing, "id = ?", id)
		if existing.PublishedAt == nil {
			now := time.Now()
			data["published_at"] = now
		}
	}
	return s.db.Model(&models.BlogPost{}).Where("id = ?", id).Updates(data).Error
}

func (s *BlogService) DeletePost(id string) error {
	return s.db.Delete(&models.BlogPost{}, "id = ?", id).Error
}

func (s *BlogService) GetRelatedPosts(currentPost *models.BlogPost, limit int) ([]models.BlogPost, error) {
	var posts []models.BlogPost
	err := s.db.Where("status = ? AND id != ?", models.StatusPublished, currentPost.ID).
		Order("published_at DESC").Limit(limit).Find(&posts).Error
	return posts, err
}

// SearchPosts filters blog posts matching query in title or excerpt.
func (s *BlogService) SearchPosts(q string, limit int) ([]models.BlogPost, error) {
	lower := strings.ToLower(q)
	var posts []models.BlogPost
	err := s.db.Where("status = ? AND (LOWER(title) LIKE ? OR LOWER(excerpt) LIKE ?)",
		models.StatusPublished, "%"+lower+"%", "%"+lower+"%").
		Limit(limit).Find(&posts).Error
	return posts, err
}
