package services

import (
	"time"

	"github.com/ai-tools-directory/internal/models"
	"github.com/ai-tools-directory/internal/utils"
	"gorm.io/gorm"
)

type AdService struct {
	db *gorm.DB
}

func NewAdService(db *gorm.DB) *AdService {
	return &AdService{db: db}
}

type AdListResult struct {
	Ads   []models.AdBanner
	Total int64
}

func (s *AdService) GetActiveAds(placement string) ([]models.AdBanner, error) {
	now := time.Now()
	var ads []models.AdBanner
	err := s.db.Where("placement = ? AND is_active = ? AND starts_at <= ? AND ends_at >= ?",
		placement, true, now, now).Order("created_at DESC").Find(&ads).Error
	return ads, err
}

func (s *AdService) LogImpression(adID, pageURL, ip string) error {
	imp := models.AdImpression{AdID: adID, PageURL: pageURL, IPHash: utils.HashIP(ip)}
	return s.db.Create(&imp).Error
}

func (s *AdService) LogClick(adID, pageURL, ip string) error {
	click := models.AdClick{AdID: adID, PageURL: pageURL, IPHash: utils.HashIP(ip)}
	return s.db.Create(&click).Error
}

func (s *AdService) GetAllAds(page, limit int) (*AdListResult, error) {
	if page < 1 { page = 1 }
	if limit < 1 { limit = 20 }
	var total int64
	s.db.Model(&models.AdBanner{}).Count(&total)
	offset := (page - 1) * limit
	var ads []models.AdBanner
	err := s.db.Order("updated_at DESC").Offset(offset).Limit(limit).Find(&ads).Error
	return &AdListResult{Ads: ads, Total: total}, err
}

func (s *AdService) GetAdByID(id string) (*models.AdBanner, error) {
	var ad models.AdBanner
	err := s.db.First(&ad, "id = ?", id).Error
	if err != nil { return nil, err }
	return &ad, nil
}

func (s *AdService) CreateAd(ad *models.AdBanner) error {
	return s.db.Create(ad).Error
}

func (s *AdService) UpdateAd(id string, data map[string]interface{}) error {
	return s.db.Model(&models.AdBanner{}).Where("id = ?", id).Updates(data).Error
}

func (s *AdService) DeleteAd(id string) error {
	return s.db.Delete(&models.AdBanner{}, "id = ?", id).Error
}
