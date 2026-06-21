package services

import (
	"errors"

	"github.com/ai-tools-directory/internal/models"
	"gorm.io/gorm"
)

// ReviewService handles review business logic.
type ReviewService struct {
	db      *gorm.DB
	toolSvc *ToolService
}

// NewReviewService creates a new ReviewService.
func NewReviewService(db *gorm.DB, toolSvc *ToolService) *ReviewService {
	return &ReviewService{db: db, toolSvc: toolSvc}
}

// ReviewListResult holds paginated review results.
type ReviewListResult struct {
	Reviews []models.Review
	Total   int64
}

// SubmitReview creates a new review (pending by default).
func (s *ReviewService) SubmitReview(review *models.Review) error {
	// Check for duplicate
	var count int64
	s.db.Model(&models.Review{}).
		Where("tool_id = ? AND user_id = ?", review.ToolID, review.UserID).
		Count(&count)
	if count > 0 {
		return errors.New("you have already reviewed this tool")
	}

	// Clamp rating 1-5
	if review.Rating < 1 {
		review.Rating = 1
	}
	if review.Rating > 5 {
		review.Rating = 5
	}
	review.Status = models.ReviewPending

	return s.db.Create(review).Error
}

// GetAllReviews returns all reviews for admin.
func (s *ReviewService) GetAllReviews(page, limit int, status string) (*ReviewListResult, error) {
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 20
	}

	query := s.db.Model(&models.Review{})
	if status != "" {
		query = query.Where("status = ?", status)
	}

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, err
	}

	offset := (page - 1) * limit
	var reviews []models.Review
	if err := query.
		Preload("User").
		Preload("Tool").
		Order("created_at DESC").
		Offset(offset).Limit(limit).
		Find(&reviews).Error; err != nil {
		return nil, err
	}

	return &ReviewListResult{Reviews: reviews, Total: total}, nil
}

// ApproveReview approves a review and recalculates tool rating.
func (s *ReviewService) ApproveReview(id string) error {
	var review models.Review
	if err := s.db.First(&review, "id = ?", id).Error; err != nil {
		return err
	}

	if err := s.db.Model(&review).Update("status", models.ReviewApproved).Error; err != nil {
		return err
	}

	return s.toolSvc.RecalculateRating(review.ToolID)
}

// RejectReview rejects a review and recalculates tool rating.
func (s *ReviewService) RejectReview(id string) error {
	var review models.Review
	if err := s.db.First(&review, "id = ?", id).Error; err != nil {
		return err
	}

	if err := s.db.Model(&review).Update("status", models.ReviewRejected).Error; err != nil {
		return err
	}

	return s.toolSvc.RecalculateRating(review.ToolID)
}

// DeleteReview deletes a review and recalculates tool rating.
func (s *ReviewService) DeleteReview(id string) error {
	var review models.Review
	if err := s.db.First(&review, "id = ?", id).Error; err != nil {
		return err
	}

	if err := s.db.Delete(&review).Error; err != nil {
		return err
	}

	return s.toolSvc.RecalculateRating(review.ToolID)
}

// GetLatestReviews returns the latest approved reviews.
func (s *ReviewService) GetLatestReviews(limit int) ([]models.Review, error) {
	var reviews []models.Review
	err := s.db.
		Preload("User").
		Preload("Tool").
		Where("status = ?", models.ReviewApproved).
		Order("created_at DESC").
		Limit(limit).
		Find(&reviews).Error
	return reviews, err
}
