package models

import (
	"time"

	"github.com/lib/pq"
)

// ─── Crawler Enums ───────────────────────────────────

type SourceType string

const (
	SourceOfficialSite SourceType = "official_site"
	SourceProductHunt  SourceType = "product_hunt"
	SourceGitHub       SourceType = "github"
	SourceRSS          SourceType = "rss"
	SourceCSV          SourceType = "csv"
	SourceJSON         SourceType = "json"
	SourceManual       SourceType = "manual"
)

type CrawlJobStatus string

const (
	CrawlQueued    CrawlJobStatus = "queued"
	CrawlRunning   CrawlJobStatus = "running"
	CrawlSucceeded CrawlJobStatus = "succeeded"
	CrawlFailed    CrawlJobStatus = "failed"
)

type PendingToolStatus string

const (
	PendingReview       PendingToolStatus = "pending_review"
	PendingApproved     PendingToolStatus = "approved"
	PendingRejected     PendingToolStatus = "rejected"
	PendingNeedsEdit    PendingToolStatus = "needs_edit"
)

type DataSourceStatus string

const (
	DataSourceActive   DataSourceStatus = "active"
	DataSourceInactive DataSourceStatus = "inactive"
	DataSourceError    DataSourceStatus = "error"
)

// ─── Crawl Job ───────────────────────────────────────

// CrawlJob tracks a single crawl request from an admin.
type CrawlJob struct {
	ID           string         `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	SourceType   SourceType     `gorm:"column:source_type;type:varchar(20);not null" json:"sourceType"`
	SourceURL    string         `gorm:"column:source_url;not null" json:"sourceUrl"`
	Status       CrawlJobStatus `gorm:"type:varchar(20);default:'queued';index" json:"status"`
	StartedAt    *time.Time     `gorm:"column:started_at" json:"startedAt"`
	FinishedAt   *time.Time     `gorm:"column:finished_at" json:"finishedAt"`
	ErrorMessage *string        `gorm:"column:error_message;type:text" json:"errorMessage"`
	ResultCount  int            `gorm:"column:result_count;default:0" json:"resultCount"`
	SearchConfig *string        `gorm:"column:search_config;type:jsonb" json:"searchConfig"`
	CreatedBy    string         `gorm:"column:created_by" json:"createdBy"`
	CreatedAt    time.Time      `gorm:"column:created_at;autoCreateTime" json:"createdAt"`
	UpdatedAt    time.Time      `gorm:"column:updated_at;autoUpdateTime" json:"updatedAt"`

	Snapshots []CrawlSnapshot `gorm:"foreignKey:CrawlJobID" json:"snapshots,omitempty"`
	Creator   User            `gorm:"foreignKey:CreatedBy" json:"creator,omitempty"`
}

func (CrawlJob) TableName() string { return "crawl_jobs" }

// ─── Crawl Snapshot ──────────────────────────────────

// CrawlSnapshot stores raw fetched content from a crawl job.
type CrawlSnapshot struct {
	ID             string    `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	CrawlJobID     string    `gorm:"column:crawl_job_id;index" json:"crawlJobId"`
	SourceURL      string    `gorm:"column:source_url;not null" json:"sourceUrl"`
	RawTitle       *string   `gorm:"column:raw_title;type:text" json:"rawTitle"`
	RawDescription *string   `gorm:"column:raw_description;type:text" json:"rawDescription"`
	RawContent     *string   `gorm:"column:raw_content;type:text" json:"rawContent"`
	RawMetadata    *string   `gorm:"column:raw_metadata;type:jsonb" json:"rawMetadata"`
	HTTPStatus     int       `gorm:"column:http_status" json:"httpStatus"`
	FetchedAt      time.Time `gorm:"column:fetched_at" json:"fetchedAt"`
	ContentHash    string    `gorm:"column:content_hash;index" json:"contentHash"`

	CrawlJob CrawlJob `gorm:"foreignKey:CrawlJobID;constraint:OnDelete:CASCADE" json:"crawlJob,omitempty"`
}

func (CrawlSnapshot) TableName() string { return "crawl_snapshots" }

// ─── Pending Tool ────────────────────────────────────

// PendingTool holds detected tool data awaiting admin review.
type PendingTool struct {
	ID                     string            `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	CrawlJobID             *string           `gorm:"column:crawl_job_id;index" json:"crawlJobId"`
	SourceURL              string            `gorm:"column:source_url;not null" json:"sourceUrl"`
	DetectedName           string            `gorm:"column:detected_name;not null" json:"detectedName"`
	DetectedSlug           string            `gorm:"column:detected_slug" json:"detectedSlug"`
	DetectedTagline        *string           `gorm:"column:detected_tagline;type:text" json:"detectedTagline"`
	DetectedDescription    *string           `gorm:"column:detected_description;type:text" json:"detectedDescription"`
	DetectedWebsiteURL     *string           `gorm:"column:detected_website_url" json:"detectedWebsiteUrl"`
	DetectedLogoURL        *string           `gorm:"column:detected_logo_url" json:"detectedLogoUrl"`
	DetectedPricingType    *string           `gorm:"column:detected_pricing_type;type:varchar(20)" json:"detectedPricingType"`
	DetectedStartingPrice  *float64          `gorm:"column:detected_starting_price;type:decimal(10,2)" json:"detectedStartingPrice"`
	DetectedCategories     pq.StringArray    `gorm:"column:detected_categories;type:text[];default:'{}'" json:"detectedCategories"`
	DetectedFeatures       pq.StringArray    `gorm:"column:detected_features;type:text[];default:'{}'" json:"detectedFeatures"`
	DetectedPros           pq.StringArray    `gorm:"column:detected_pros;type:text[];default:'{}'" json:"detectedPros"`
	DetectedCons           pq.StringArray    `gorm:"column:detected_cons;type:text[];default:'{}'" json:"detectedCons"`
	DetectedUseCases       pq.StringArray    `gorm:"column:detected_use_cases;type:text[];default:'{}'" json:"detectedUseCases"`
	DetectedFAQ            *string           `gorm:"column:detected_faq;type:jsonb" json:"detectedFaq"`
	ConfidenceScore        float64           `gorm:"column:confidence_score;type:decimal(5,2);default:0" json:"confidenceScore"`
	DuplicateCandidateID   *string           `gorm:"column:duplicate_candidate_tool_id" json:"duplicateCandidateToolId"`
	Status                 PendingToolStatus `gorm:"type:varchar(20);default:'pending_review';index" json:"status"`
	ReviewerNotes          *string           `gorm:"column:reviewer_notes;type:text" json:"reviewerNotes"`
	CreatedAt              time.Time         `gorm:"column:created_at;autoCreateTime" json:"createdAt"`
	UpdatedAt              time.Time         `gorm:"column:updated_at;autoUpdateTime" json:"updatedAt"`

	CrawlJob           *CrawlJob `gorm:"foreignKey:CrawlJobID" json:"crawlJob,omitempty"`
	DuplicateCandidate *AiTool   `gorm:"foreignKey:DuplicateCandidateID" json:"duplicateCandidate,omitempty"`
}

func (PendingTool) TableName() string { return "pending_tools" }

// ─── Data Source ─────────────────────────────────────

// DataSource links an approved tool to its external data source for periodic re-crawling.
type DataSource struct {
	ID              string           `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	ToolID          string           `gorm:"column:tool_id;index" json:"toolId"`
	SourceType      SourceType       `gorm:"column:source_type;type:varchar(20);not null" json:"sourceType"`
	SourceURL       string           `gorm:"column:source_url;not null" json:"sourceUrl"`
	LastCheckedAt   *time.Time       `gorm:"column:last_checked_at" json:"lastCheckedAt"`
	LastContentHash *string          `gorm:"column:last_content_hash" json:"lastContentHash"`
	Status          DataSourceStatus `gorm:"type:varchar(20);default:'active'" json:"status"`
	Notes           *string          `gorm:"type:text" json:"notes"`
	CreatedAt       time.Time        `gorm:"column:created_at;autoCreateTime" json:"createdAt"`
	UpdatedAt       time.Time        `gorm:"column:updated_at;autoUpdateTime" json:"updatedAt"`

	Tool AiTool `gorm:"foreignKey:ToolID;constraint:OnDelete:CASCADE" json:"tool,omitempty"`
}

func (DataSource) TableName() string { return "data_sources" }

// ─── Tool Update ─────────────────────────────────────

// ToolUpdate stores RSS/changelog entries for tools.
type ToolUpdate struct {
	ID           string    `gorm:"primaryKey;type:varchar(25);default:gen_random_uuid()" json:"id"`
	ToolID       string    `gorm:"column:tool_id;index" json:"toolId"`
	DataSourceID *string   `gorm:"column:data_source_id" json:"dataSourceId"`
	Title        string    `gorm:"not null" json:"title"`
	Content      *string   `gorm:"type:text" json:"content"`
	URL          *string   `json:"url"`
	PublishedAt  time.Time `gorm:"column:published_at" json:"publishedAt"`
	ContentHash  string    `gorm:"column:content_hash;index" json:"contentHash"`
	IsReviewed   bool      `gorm:"column:is_reviewed;default:false" json:"isReviewed"`
	CreatedAt    time.Time `gorm:"column:created_at;autoCreateTime" json:"createdAt"`

	Tool       AiTool      `gorm:"foreignKey:ToolID;constraint:OnDelete:CASCADE" json:"tool,omitempty"`
	DataSource *DataSource `gorm:"foreignKey:DataSourceID" json:"dataSource,omitempty"`
}

func (ToolUpdate) TableName() string { return "tool_updates" }

