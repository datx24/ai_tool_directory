// Package config loads application configuration from environment variables.
package config

import (
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

// Config holds all application configuration.
type Config struct {
	Env      string
	Port     int
	SiteURL  string
	SiteName string

	DatabaseURL string

	Session SessionConfig
	Admin   AdminConfig
	Adsense AdsenseConfig
	GA      GAConfig

	Pagination PaginationConfig
	RateLimit  RateLimitConfig
	Upload     UploadConfig
	Crawler    CrawlerConfig
}

type SessionConfig struct {
	Secret string
	MaxAge int // seconds
}

type AdminConfig struct {
	Email    string
	Password string
	Name     string
}

type AdsenseConfig struct {
	ClientID string
	SlotID   string
}

type GAConfig struct {
	TrackingID string
}

type PaginationConfig struct {
	DefaultLimit int
	MaxLimit     int
}

type RateLimitConfig struct {
	WindowSeconds int
	Max           int
}

type UploadConfig struct {
	MaxSize      int64
	AllowedTypes []string
}

type CrawlerConfig struct {
	ProductHuntToken string
	GitHubToken      string
	TimeoutSeconds   int
	RateLimitMs      int
	MaxRetries       int
	MaxBodySize      int64 // bytes
}

// Load reads environment variables and returns a Config.
func Load() *Config {
	// Load .env file if it exists (ignore error if missing)
	_ = godotenv.Load()

	port, _ := strconv.Atoi(getEnv("PORT", "3000"))

	return &Config{
		Env:      getEnv("APP_ENV", "development"),
		Port:     port,
		SiteURL:  getEnv("SITE_URL", "http://localhost:3000"),
		SiteName: getEnv("SITE_NAME", "AI Tools Directory"),

		DatabaseURL: getEnv("DATABASE_URL", "host=localhost user=postgres password=postgres dbname=ai_tools_directory port=5432 sslmode=disable"),

		Session: SessionConfig{
			Secret: getEnv("SESSION_SECRET", "fallback-secret-key"),
			MaxAge: 7 * 24 * 60 * 60, // 7 days
		},

		Admin: AdminConfig{
			Email:    getEnv("ADMIN_EMAIL", "admin@aitools.dev"),
			Password: getEnv("ADMIN_PASSWORD", "Admin123!@#"),
			Name:     getEnv("ADMIN_NAME", "Admin"),
		},

		Adsense: AdsenseConfig{
			ClientID: getEnv("ADSENSE_CLIENT_ID", ""),
			SlotID:   getEnv("ADSENSE_SLOT_ID", ""),
		},

		GA: GAConfig{
			TrackingID: getEnv("GA_TRACKING_ID", ""),
		},

		Pagination: PaginationConfig{
			DefaultLimit: 12,
			MaxLimit:     50,
		},

		RateLimit: RateLimitConfig{
			WindowSeconds: 15 * 60,
			Max:           100,
		},

		Upload: UploadConfig{
			MaxSize:      5 * 1024 * 1024, // 5MB
			AllowedTypes: []string{"image/jpeg", "image/png", "image/webp", "image/svg+xml"},
		},

		Crawler: CrawlerConfig{
			ProductHuntToken: getEnv("PRODUCTHUNT_TOKEN", ""),
			GitHubToken:      getEnv("GITHUB_TOKEN", ""),
			TimeoutSeconds:   envInt("CRAWLER_TIMEOUT", 15),
			RateLimitMs:      envInt("CRAWLER_RATE_LIMIT_MS", 2000),
			MaxRetries:       envInt("CRAWLER_MAX_RETRIES", 3),
			MaxBodySize:      int64(envInt("CRAWLER_MAX_BODY_MB", 2)) * 1024 * 1024,
		},
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func envInt(key string, fallback int) int {
	if v := os.Getenv(key); v != "" {
		if n, err := strconv.Atoi(v); err == nil {
			return n
		}
	}
	return fallback
}
