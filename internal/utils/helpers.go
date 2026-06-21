// Package utils provides general utility helpers.
package utils

import (
	"crypto/sha256"
	"fmt"
	"math"
	"strings"
	"time"

	"github.com/gosimple/slug"
)

// CreateSlug generates a URL-friendly slug from text.
func CreateSlug(text string) string {
	return slug.Make(text)
}

// HashIP hashes an IP address for privacy-preserving analytics.
func HashIP(ip string) string {
	h := sha256.Sum256([]byte(ip + "salt_ai_tools"))
	return fmt.Sprintf("%x", h)[:16]
}

// Pagination holds pagination metadata.
type Pagination struct {
	CurrentPage int
	PerPage     int
	Total       int64
	TotalPages  int
	HasNext     bool
	HasPrev     bool
	NextPage    int
	PrevPage    int
}

// Paginate calculates pagination metadata.
func Paginate(page, limit int, total int64) Pagination {
	if page < 1 { page = 1 }
	if limit < 1 { limit = 12 }
	if limit > 50 { limit = 50 }

	totalPages := int(math.Ceil(float64(total) / float64(limit)))

	p := Pagination{
		CurrentPage: page,
		PerPage:     limit,
		Total:       total,
		TotalPages:  totalPages,
		HasNext:     page < totalPages,
		HasPrev:     page > 1,
	}
	if p.HasNext { p.NextPage = page + 1 }
	if p.HasPrev { p.PrevPage = page - 1 }
	return p
}

// FormatPrice formats a price for display.
func FormatPrice(price *float64, currency string) string {
	if price == nil || *price == 0 { return "Free" }
	if currency == "" { currency = "USD" }
	return fmt.Sprintf("$%.2f", *price)
}

// FormatDate formats a date for display.
func FormatDate(t *time.Time) string {
	if t == nil { return "" }
	return t.Format("January 2, 2006")
}

// Truncate truncates text to a specified length.
func Truncate(text string, length int) string {
	if text == "" { return "" }
	if len(text) <= length { return text }
	truncated := text[:length]
	if idx := strings.LastIndex(truncated, " "); idx > 0 {
		truncated = truncated[:idx]
	}
	return truncated + "..."
}

// PricingLabel returns a display label for a pricing type.
func PricingLabel(ptype string) string {
	labels := map[string]string{
		"FREE": "Free", "FREEMIUM": "Freemium",
		"PAID": "Paid", "FREE_TRIAL": "Free Trial",
	}
	if label, ok := labels[ptype]; ok { return label }
	return ptype
}

// StarRating generates star rating HTML.
func StarRating(rating float64) string {
	full := int(math.Floor(rating))
	half := 0
	if rating-float64(full) >= 0.5 { half = 1 }
	empty := 5 - full - half

	var b strings.Builder
	for i := 0; i < full; i++ { b.WriteString(`<i class="star star--full">★</i>`) }
	if half > 0 { b.WriteString(`<i class="star star--half">★</i>`) }
	for i := 0; i < empty; i++ { b.WriteString(`<i class="star star--empty">☆</i>`) }
	return b.String()
}
