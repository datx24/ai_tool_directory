/*
AI Tools Directory - Main Application Entry Point
Gin + GORM + PostgreSQL (Go port of Express.js/Prisma version)
*/
package main

import (
	"fmt"
	"html/template"
	"log"
	"path/filepath"
	"runtime"

	"github.com/ai-tools-directory/internal/config"
	"github.com/ai-tools-directory/internal/handlers"
	"github.com/ai-tools-directory/internal/models"
	"github.com/ai-tools-directory/internal/routes"
	"github.com/ai-tools-directory/internal/services"
	"github.com/ai-tools-directory/internal/utils"
	"github.com/gin-contrib/sessions"
	"github.com/gin-contrib/sessions/cookie"
	"github.com/gin-gonic/gin"
)

func main() {
	// Load configuration
	cfg := config.Load()

	// Set Gin mode
	if cfg.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	// Initialize database
	db := config.InitDB(cfg)

	// Auto-migrate database tables
	if err := models.AutoMigrate(db); err != nil {
		log.Fatalf("Failed to auto-migrate: %v", err)
	}
	fmt.Println("✅ Database migrated successfully")

	// Initialize services
	svc := services.NewServices(db)
	svc.InitCrawlerServices(&cfg.Crawler)

	// Seed admin user
	if err := svc.Auth.EnsureAdmin(cfg.Admin.Name, cfg.Admin.Email, cfg.Admin.Password); err != nil {
		log.Printf("Warning: failed to seed admin user: %v", err)
	}

	// Initialize Gin router
	r := gin.Default()

	// ─── Template Functions ──────────────────────────
	r.SetFuncMap(template.FuncMap{
		"formatPrice":  func(p *float64, c string) string { return utils.FormatPrice(p, c) },
		"formatDate":   utils.FormatDate,
		"truncate":     utils.Truncate,
		"pricingLabel": utils.PricingLabel,
		"starRating":   func(r float64) template.HTML { return template.HTML(utils.StarRating(r)) },
		"toJSON":       func(v interface{}) template.JS { return template.JS(utils.ToJSON(v)) },
		"safeHTML":     func(s string) template.HTML { return template.HTML(s) },
		"derefStr":     func(s *string) string { if s == nil { return "" }; return *s },
		"seq": func(n int) []int {
			s := make([]int, n)
			for i := range s { s[i] = i + 1 }
			return s
		},
		"add": func(a, b int) int { return a + b },
		"sub": func(a, b int) int { return a - b },
	})

	// ─── Templates ───────────────────────────────────
	_, filename, _, _ := runtime.Caller(0)
	rootDir := filepath.Dir(filename)
	r.LoadHTMLGlob(filepath.Join(rootDir, "templates", "**", "*.html"))

	// ─── Static Files ────────────────────────────────
	r.Static("/static", filepath.Join(rootDir, "public"))
	r.Static("/uploads", filepath.Join(rootDir, "public", "uploads"))

	// ─── Sessions ────────────────────────────────────
	store := cookie.NewStore([]byte(cfg.Session.Secret))
	store.Options(sessions.Options{
		MaxAge:   cfg.Session.MaxAge,
		HttpOnly: true,
		Path:     "/",
	})
	r.Use(sessions.Sessions("ai_tools_session", store))

	// ─── Handlers & Routes ───────────────────────────
	h := handlers.NewHandler(svc, cfg)
	routes.Setup(r, h)

	// ─── Start Server ────────────────────────────────
	addr := fmt.Sprintf(":%d", cfg.Port)
	fmt.Printf("\n🚀 AI Tools Directory running at %s\n", cfg.SiteURL)
	fmt.Printf("   Environment: %s\n", cfg.Env)
	fmt.Printf("   Port: %d\n\n", cfg.Port)

	if err := r.Run(addr); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
