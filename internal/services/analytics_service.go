package services

import (
	"github.com/ai-tools-directory/internal/models"
	"github.com/ai-tools-directory/internal/utils"
	"gorm.io/gorm"
)

type AnalyticsService struct {
	db *gorm.DB
}

func NewAnalyticsService(db *gorm.DB) *AnalyticsService {
	return &AnalyticsService{db: db}
}

type DashboardStats struct {
	TotalTools     int64
	PendingReviews int64
	TotalClicks    int64
	ActiveAds      int64
	TopByClicks    []models.AiTool
	TopByViews     []models.AiTool
}

func (s *AnalyticsService) LogPageView(pageType, pageID, pageURL, ip string) {
	pv := models.PageView{PageType: pageType, PageURL: pageURL}
	if pageID != "" { pv.PageID = &pageID }
	if ip != "" { h := utils.HashIP(ip); pv.IPHash = &h }
	s.db.Create(&pv)
}

func (s *AnalyticsService) LogAffiliateClick(toolID string, userID *string, ip, userAgent, referrer string) {
	s.db.Model(&models.AiTool{}).Where("id = ?", toolID).
		UpdateColumn("click_count", gorm.Expr("click_count + 1"))
	click := models.AffiliateClick{
		ToolID: toolID, UserID: userID, IPHash: utils.HashIP(ip),
	}
	if userAgent != "" { click.UserAgent = &userAgent }
	if referrer != "" { click.Referrer = &referrer }
	s.db.Create(&click)
}

func (s *AnalyticsService) LogSearchQuery(query string, results int, ip string) {
	sq := models.SearchQuery{Query: query, Results: results}
	if ip != "" { h := utils.HashIP(ip); sq.IPHash = &h }
	s.db.Create(&sq)
}

func (s *AnalyticsService) GetDashboardStats() (*DashboardStats, error) {
	stats := &DashboardStats{}
	s.db.Model(&models.AiTool{}).Where("status = ?", models.StatusPublished).Count(&stats.TotalTools)
	s.db.Model(&models.Review{}).Where("status = ?", models.ReviewPending).Count(&stats.PendingReviews)
	s.db.Model(&models.AffiliateClick{}).Count(&stats.TotalClicks)
	s.db.Model(&models.AdBanner{}).Where("is_active = ?", true).Count(&stats.ActiveAds)

	s.db.Where("status = ?", models.StatusPublished).Order("click_count DESC").Limit(5).Find(&stats.TopByClicks)
	s.db.Where("status = ?", models.StatusPublished).Order("view_count DESC").Limit(5).Find(&stats.TopByViews)

	return stats, nil
}

type ToolAnalyticsResult struct {
	Tools []models.AiTool
	Total int64
}

func (s *AnalyticsService) GetToolAnalytics(page, limit int) (*ToolAnalyticsResult, error) {
	if page < 1 { page = 1 }
	if limit < 1 { limit = 20 }
	var total int64
	s.db.Model(&models.AiTool{}).Count(&total)
	offset := (page - 1) * limit
	var tools []models.AiTool
	err := s.db.Select("id, name, slug, view_count, click_count").
		Order("view_count DESC").Offset(offset).Limit(limit).Find(&tools).Error
	return &ToolAnalyticsResult{Tools: tools, Total: total}, err
}

func (s *AnalyticsService) GetSearchAnalytics(limit int) ([]models.SearchQuery, error) {
	var queries []models.SearchQuery
	err := s.db.Order("created_at DESC").Limit(limit).Find(&queries).Error
	return queries, err
}
