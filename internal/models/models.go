// Package models defines database models for the AI Tools Directory.
// These correspond to the Prisma schema models.
package models

import (
	"time"

	"github.com/lib/pq"
	"gorm.io/gorm"
)

// ─── Enums ───────────────────────────────────────────

type Role string

const (
	RoleUser   Role = "USER"
	RoleEditor Role = "EDITOR"
	RoleAdmin  Role = "ADMIN"
)

type PricingType string

const (
	PricingFree      PricingType = "FREE"
	PricingFreemium  PricingType = "FREEMIUM"
	PricingPaid      PricingType = "PAID"
	PricingFreeTrial PricingType = "FREE_TRIAL"
)

type ToolStatus string

const (
	StatusDraft     ToolStatus = "DRAFT"
	StatusPublished ToolStatus = "PUBLISHED"
	StatusArchived  ToolStatus = "ARCHIVED"
)

type ReviewStatus string

const (
	ReviewPending  ReviewStatus = "PENDING"
	ReviewApproved ReviewStatus = "APPROVED"
	ReviewRejected ReviewStatus = "REJECTED"
)

type AdPlacement string

const (
	PlacementHomepageTop  AdPlacement = "HOMEPAGE_TOP"
	PlacementSidebar      AdPlacement = "SIDEBAR"
	PlacementToolDetail   AdPlacement = "TOOL_DETAIL"
	PlacementCategoryPage AdPlacement = "CATEGORY_PAGE"
	PlacementBlogPost     AdPlacement = "BLOG_POST"
)

// ─── User ────────────────────────────────────────────

type User struct {
	ID           string         `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	Name         string         `gorm:"not null" json:"name"`
	Email        string         `gorm:"uniqueIndex;not null" json:"email"`
	PasswordHash string         `gorm:"column:password_hash;not null" json:"-"`
	Role         Role           `gorm:"type:varchar(10);default:'USER'" json:"role"`
	AvatarURL    *string        `gorm:"column:avatar_url" json:"avatarUrl"`
	CreatedAt    time.Time      `gorm:"column:created_at;autoCreateTime" json:"createdAt"`
	UpdatedAt    time.Time      `gorm:"column:updated_at;autoUpdateTime" json:"updatedAt"`
	DeletedAt    gorm.DeletedAt `gorm:"index" json:"-"`

	Reviews   []Review         `gorm:"foreignKey:UserID" json:"reviews,omitempty"`
	BlogPosts []BlogPost       `gorm:"foreignKey:AuthorID" json:"blogPosts,omitempty"`
	Clicks    []AffiliateClick `gorm:"foreignKey:UserID" json:"clicks,omitempty"`
}

func (User) TableName() string { return "users" }

// ─── Category ────────────────────────────────────────

type Category struct {
	ID              string    `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	Name            string    `gorm:"not null" json:"name"`
	Slug            string    `gorm:"uniqueIndex;not null" json:"slug"`
	Description     *string   `gorm:"type:text" json:"description"`
	Icon            *string   `json:"icon"`
	MetaTitle       *string   `gorm:"column:meta_title" json:"metaTitle"`
	MetaDescription *string   `gorm:"column:meta_description;type:text" json:"metaDescription"`
	SortOrder       int       `gorm:"column:sort_order;default:0" json:"sortOrder"`
	CreatedAt       time.Time `gorm:"column:created_at;autoCreateTime" json:"createdAt"`
	UpdatedAt       time.Time `gorm:"column:updated_at;autoUpdateTime" json:"updatedAt"`

	Tools []AiTool `gorm:"foreignKey:CategoryID" json:"tools,omitempty"`

	// Virtual field for tool count (populated manually)
	ToolCount int `gorm:"-" json:"toolCount"`
}

func (Category) TableName() string { return "categories" }

// ─── AI Tool ─────────────────────────────────────────

type AiTool struct {
	ID               string         `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	Name             string         `gorm:"not null" json:"name"`
	Slug             string         `gorm:"uniqueIndex;not null" json:"slug"`
	ShortDescription *string        `gorm:"column:short_description;type:text" json:"shortDescription"`
	FullDescription  *string        `gorm:"column:full_description;type:text" json:"fullDescription"`
	LogoURL          *string        `gorm:"column:logo_url" json:"logoUrl"`
	WebsiteURL       *string        `gorm:"column:website_url" json:"websiteUrl"`
	AffiliateURL     *string        `gorm:"column:affiliate_url" json:"affiliateUrl"`
	PricingType      PricingType    `gorm:"column:pricing_type;type:varchar(20);default:'FREE'" json:"pricingType"`
	StartingPrice    *float64       `gorm:"column:starting_price;type:decimal(10,2)" json:"startingPrice"`
	Currency         string         `gorm:"default:'USD'" json:"currency"`
	BillingCycle     *string        `gorm:"column:billing_cycle" json:"billingCycle"`
	CategoryID       string         `gorm:"column:category_id;index" json:"categoryId"`
	Tags             pq.StringArray `gorm:"type:text[];default:'{}'" json:"tags"`
	Pros             pq.StringArray `gorm:"type:text[];default:'{}'" json:"pros"`
	Cons             pq.StringArray `gorm:"type:text[];default:'{}'" json:"cons"`
	UseCases         pq.StringArray `gorm:"column:use_cases;type:text[];default:'{}'" json:"useCases"`
	RatingAverage    float64        `gorm:"column:rating_average;type:decimal(3,2);default:0" json:"ratingAverage"`
	RatingCount      int            `gorm:"column:rating_count;default:0" json:"ratingCount"`
	ViewCount        int            `gorm:"column:view_count;default:0" json:"viewCount"`
	ClickCount       int            `gorm:"column:click_count;default:0" json:"clickCount"`
	IsFeatured       bool           `gorm:"column:is_featured;default:false" json:"isFeatured"`
	IsSponsored      bool           `gorm:"column:is_sponsored;default:false" json:"isSponsored"`
	Status           ToolStatus     `gorm:"type:varchar(20);default:'DRAFT';index" json:"status"`
	MetaTitle        *string        `gorm:"column:meta_title" json:"metaTitle"`
	MetaDescription  *string        `gorm:"column:meta_description;type:text" json:"metaDescription"`
	CanonicalURL     *string        `gorm:"column:canonical_url" json:"canonicalUrl"`
	CreatedAt        time.Time      `gorm:"column:created_at;autoCreateTime" json:"createdAt"`
	UpdatedAt        time.Time      `gorm:"column:updated_at;autoUpdateTime" json:"updatedAt"`

	Category     Category         `gorm:"foreignKey:CategoryID" json:"category,omitempty"`
	PricingPlans []PricingPlan    `gorm:"foreignKey:ToolID" json:"pricingPlans,omitempty"`
	Reviews      []Review         `gorm:"foreignKey:ToolID" json:"reviews,omitempty"`
	Clicks       []AffiliateClick `gorm:"foreignKey:ToolID" json:"clicks,omitempty"`
	Comparisons  []ComparisonTool `gorm:"foreignKey:ToolID" json:"comparisons,omitempty"`
}

func (AiTool) TableName() string { return "ai_tools" }

// ─── Pricing Plan ────────────────────────────────────

type PricingPlan struct {
	ID           string         `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	ToolID       string         `gorm:"column:tool_id;index" json:"toolId"`
	Name         string         `gorm:"not null" json:"name"`
	Price        float64        `gorm:"type:decimal(10,2)" json:"price"`
	Currency     string         `gorm:"default:'USD'" json:"currency"`
	BillingCycle *string        `gorm:"column:billing_cycle" json:"billingCycle"`
	Features     pq.StringArray `gorm:"type:text[];default:'{}'" json:"features"`
	Limitations  pq.StringArray `gorm:"type:text[];default:'{}'" json:"limitations"`
	IsPopular    bool           `gorm:"column:is_popular;default:false" json:"isPopular"`
	CreatedAt    time.Time      `gorm:"column:created_at;autoCreateTime" json:"createdAt"`
	UpdatedAt    time.Time      `gorm:"column:updated_at;autoUpdateTime" json:"updatedAt"`

	Tool AiTool `gorm:"foreignKey:ToolID;constraint:OnDelete:CASCADE" json:"tool,omitempty"`
}

func (PricingPlan) TableName() string { return "pricing_plans" }

// ─── Review ──────────────────────────────────────────

type Review struct {
	ID        string         `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	ToolID    string         `gorm:"column:tool_id;index" json:"toolId"`
	UserID    string         `gorm:"column:user_id;index" json:"userId"`
	Rating    int            `gorm:"not null" json:"rating"`
	Title     string         `gorm:"not null" json:"title"`
	Content   string         `gorm:"type:text;not null" json:"content"`
	Pros      pq.StringArray `gorm:"type:text[];default:'{}'" json:"pros"`
	Cons      pq.StringArray `gorm:"type:text[];default:'{}'" json:"cons"`
	Status    ReviewStatus   `gorm:"type:varchar(20);default:'PENDING';index" json:"status"`
	CreatedAt time.Time      `gorm:"column:created_at;autoCreateTime" json:"createdAt"`
	UpdatedAt time.Time      `gorm:"column:updated_at;autoUpdateTime" json:"updatedAt"`

	Tool AiTool `gorm:"foreignKey:ToolID;constraint:OnDelete:CASCADE" json:"tool,omitempty"`
	User User   `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE" json:"user,omitempty"`
}

func (Review) TableName() string { return "reviews" }

// ─── Comparison ──────────────────────────────────────

type Comparison struct {
	ID              string     `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	Slug            string     `gorm:"uniqueIndex;not null" json:"slug"`
	Title           string     `gorm:"not null" json:"title"`
	Description     *string    `gorm:"type:text" json:"description"`
	Conclusion      *string    `gorm:"type:text" json:"conclusion"`
	MetaTitle       *string    `gorm:"column:meta_title" json:"metaTitle"`
	MetaDescription *string    `gorm:"column:meta_description;type:text" json:"metaDescription"`
	Status          ToolStatus `gorm:"type:varchar(20);default:'DRAFT'" json:"status"`
	CreatedAt       time.Time  `gorm:"column:created_at;autoCreateTime" json:"createdAt"`
	UpdatedAt       time.Time  `gorm:"column:updated_at;autoUpdateTime" json:"updatedAt"`

	Tools []ComparisonTool `gorm:"foreignKey:ComparisonID" json:"tools,omitempty"`
}

func (Comparison) TableName() string { return "comparisons" }

type ComparisonTool struct {
	ID           string `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	ComparisonID string `gorm:"column:comparison_id;uniqueIndex:idx_comparison_tool" json:"comparisonId"`
	ToolID       string `gorm:"column:tool_id;uniqueIndex:idx_comparison_tool" json:"toolId"`
	SortOrder    int    `gorm:"column:sort_order;default:0" json:"sortOrder"`

	Comparison Comparison `gorm:"foreignKey:ComparisonID;constraint:OnDelete:CASCADE" json:"comparison,omitempty"`
	Tool       AiTool     `gorm:"foreignKey:ToolID;constraint:OnDelete:CASCADE" json:"tool,omitempty"`
}

func (ComparisonTool) TableName() string { return "comparison_tools" }

// ─── Blog Post ───────────────────────────────────────

type BlogPost struct {
	ID              string     `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	Title           string     `gorm:"not null" json:"title"`
	Slug            string     `gorm:"uniqueIndex;not null" json:"slug"`
	Excerpt         *string    `gorm:"type:text" json:"excerpt"`
	Content         string     `gorm:"type:text;not null" json:"content"`
	CoverImage      *string    `gorm:"column:cover_image" json:"coverImage"`
	AuthorID        string     `gorm:"column:author_id;index" json:"authorId"`
	Status          ToolStatus `gorm:"type:varchar(20);default:'DRAFT';index" json:"status"`
	MetaTitle       *string    `gorm:"column:meta_title" json:"metaTitle"`
	MetaDescription *string    `gorm:"column:meta_description;type:text" json:"metaDescription"`
	CanonicalURL    *string    `gorm:"column:canonical_url" json:"canonicalUrl"`
	PublishedAt     *time.Time `gorm:"column:published_at" json:"publishedAt"`
	CreatedAt       time.Time  `gorm:"column:created_at;autoCreateTime" json:"createdAt"`
	UpdatedAt       time.Time  `gorm:"column:updated_at;autoUpdateTime" json:"updatedAt"`

	Author User `gorm:"foreignKey:AuthorID" json:"author,omitempty"`

	// Virtual field (populated after markdown rendering)
	HTMLContent string `gorm:"-" json:"-"`
}

func (BlogPost) TableName() string { return "blog_posts" }

// ─── Ad Banner ───────────────────────────────────────

type AdBanner struct {
	ID        string      `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	Title     string      `gorm:"not null" json:"title"`
	ImageURL  *string     `gorm:"column:image_url" json:"imageUrl"`
	TargetURL string      `gorm:"column:target_url;not null" json:"targetUrl"`
	Placement AdPlacement `gorm:"type:varchar(20);not null" json:"placement"`
	StartsAt  time.Time   `gorm:"column:starts_at" json:"startsAt"`
	EndsAt    time.Time   `gorm:"column:ends_at" json:"endsAt"`
	IsActive  bool        `gorm:"column:is_active;default:true" json:"isActive"`
	CreatedAt time.Time   `gorm:"column:created_at;autoCreateTime" json:"createdAt"`
	UpdatedAt time.Time   `gorm:"column:updated_at;autoUpdateTime" json:"updatedAt"`

	Impressions []AdImpression `gorm:"foreignKey:AdID" json:"impressions,omitempty"`
	AdClicks    []AdClick      `gorm:"foreignKey:AdID" json:"adClicks,omitempty"`
}

func (AdBanner) TableName() string { return "ad_banners" }

// ─── Affiliate Click ─────────────────────────────────

type AffiliateClick struct {
	ID        string    `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	ToolID    string    `gorm:"column:tool_id;index" json:"toolId"`
	UserID    *string   `gorm:"column:user_id" json:"userId"`
	IPHash    string    `gorm:"column:ip_hash" json:"ipHash"`
	UserAgent *string   `gorm:"column:user_agent" json:"userAgent"`
	Referrer  *string   `json:"referrer"`
	ClickedAt time.Time `gorm:"column:clicked_at;autoCreateTime;index" json:"clickedAt"`

	Tool AiTool `gorm:"foreignKey:ToolID;constraint:OnDelete:CASCADE" json:"tool,omitempty"`
	User *User  `gorm:"foreignKey:UserID;constraint:OnDelete:SET NULL" json:"user,omitempty"`
}

func (AffiliateClick) TableName() string { return "affiliate_clicks" }

// ─── Ad Impression ───────────────────────────────────

type AdImpression struct {
	ID        string    `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	AdID      string    `gorm:"column:ad_id;index" json:"adId"`
	PageURL   string    `gorm:"column:page_url" json:"pageUrl"`
	IPHash    string    `gorm:"column:ip_hash" json:"ipHash"`
	CreatedAt time.Time `gorm:"column:created_at;autoCreateTime" json:"createdAt"`

	Ad AdBanner `gorm:"foreignKey:AdID;constraint:OnDelete:CASCADE" json:"ad,omitempty"`
}

func (AdImpression) TableName() string { return "ad_impressions" }

// ─── Ad Click ────────────────────────────────────────

type AdClick struct {
	ID        string    `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	AdID      string    `gorm:"column:ad_id;index" json:"adId"`
	PageURL   string    `gorm:"column:page_url" json:"pageUrl"`
	IPHash    string    `gorm:"column:ip_hash" json:"ipHash"`
	CreatedAt time.Time `gorm:"column:created_at;autoCreateTime" json:"createdAt"`

	Ad AdBanner `gorm:"foreignKey:AdID;constraint:OnDelete:CASCADE" json:"ad,omitempty"`
}

func (AdClick) TableName() string { return "ad_clicks" }

// ─── Search Query Log ────────────────────────────────

type SearchQuery struct {
	ID        string    `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	Query     string    `gorm:"not null" json:"query"`
	Results   int       `gorm:"default:0" json:"results"`
	IPHash    *string   `gorm:"column:ip_hash" json:"ipHash"`
	CreatedAt time.Time `gorm:"column:created_at;autoCreateTime;index" json:"createdAt"`
}

func (SearchQuery) TableName() string { return "search_queries" }

// ─── Page View ───────────────────────────────────────

type PageView struct {
	ID        string    `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	PageType  string    `gorm:"column:page_type;index:idx_page_type_id" json:"pageType"`
	PageID    *string   `gorm:"column:page_id;index:idx_page_type_id" json:"pageId"`
	PageURL   string    `gorm:"column:page_url" json:"pageUrl"`
	IPHash    *string   `gorm:"column:ip_hash" json:"ipHash"`
	CreatedAt time.Time `gorm:"column:created_at;autoCreateTime;index" json:"createdAt"`
}

func (PageView) TableName() string { return "page_views" }

// AutoMigrate runs GORM auto-migration for all models.
func AutoMigrate(db *gorm.DB) error {
	return db.AutoMigrate(
		&User{},
		&Category{},
		&AiTool{},
		&PricingPlan{},
		&Review{},
		&Comparison{},
		&ComparisonTool{},
		&BlogPost{},
		&AdBanner{},
		&AffiliateClick{},
		&AdImpression{},
		&AdClick{},
		&SearchQuery{},
		&PageView{},
		// Crawler pipeline
		&CrawlJob{},
		&CrawlSnapshot{},
		&PendingTool{},
		&DataSource{},
		&ToolUpdate{},
	)
}
