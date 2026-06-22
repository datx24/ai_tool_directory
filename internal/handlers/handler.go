// Package handlers contains HTTP request handlers.
package handlers

import (
	"github.com/ai-tools-directory/internal/config"
	"github.com/ai-tools-directory/internal/services"
	"github.com/ai-tools-directory/internal/utils"
	"github.com/gin-gonic/gin"
)

// Handler holds shared dependencies for all handlers.
type Handler struct {
	Svc            *services.Services
	Cfg            *config.Config
	SEO            *utils.SeoHelper
	CrawlerService *services.CrawlerService
}

// NewHandler creates a new Handler.
func NewHandler(svc *services.Services, cfg *config.Config) *Handler {
	return &Handler{
		Svc:            svc,
		Cfg:            cfg,
		SEO:            utils.NewSeoHelper(cfg.SiteURL, cfg.SiteName),
		CrawlerService: services.NewCrawlerService(svc.DB()),
	}
}

func (h *Handler) serverError(c *gin.Context, err error) {
	c.String(500, "Internal Server Error: %v", err)
}
