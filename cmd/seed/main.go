package main

import (
	"fmt"
	"log"

	"github.com/ai-tools-directory/internal/config"
	"github.com/ai-tools-directory/internal/models"
	"github.com/lib/pq"
)

func main() {
	cfg := config.Load()
	db := config.InitDB(cfg)

	// Auto migrate
	if err := models.AutoMigrate(db); err != nil {
		log.Fatalf("Migration failed: %v", err)
	}
	fmt.Println("✅ Migration done")

	// ─── Categories ──────────────────────────────────
	categories := []models.Category{
		{Name: "AI Writing", Slug: "ai-writing", Description: strPtr("AI tools for writing, copywriting, and content generation"), Icon: strPtr("✍️"), SortOrder: 1},
		{Name: "AI Image", Slug: "ai-image", Description: strPtr("AI image generation, editing, and enhancement tools"), Icon: strPtr("🎨"), SortOrder: 2},
		{Name: "AI Coding", Slug: "ai-coding", Description: strPtr("AI-powered code assistants, debuggers, and dev tools"), Icon: strPtr("💻"), SortOrder: 3},
		{Name: "AI Chatbot", Slug: "ai-chatbot", Description: strPtr("Conversational AI, chatbots, and virtual assistants"), Icon: strPtr("🤖"), SortOrder: 4},
		{Name: "AI Video", Slug: "ai-video", Description: strPtr("AI video generation, editing, and enhancement"), Icon: strPtr("🎬"), SortOrder: 5},
		{Name: "AI Audio", Slug: "ai-audio", Description: strPtr("AI music, voice, and audio processing tools"), Icon: strPtr("🎵"), SortOrder: 6},
		{Name: "AI Marketing", Slug: "ai-marketing", Description: strPtr("AI tools for marketing, SEO, and social media"), Icon: strPtr("📈"), SortOrder: 7},
		{Name: "AI Productivity", Slug: "ai-productivity", Description: strPtr("AI tools for productivity, automation, and workflow"), Icon: strPtr("⚡"), SortOrder: 8},
		{Name: "AI Research", Slug: "ai-research", Description: strPtr("AI research assistants, summarizers, and analysis tools"), Icon: strPtr("🔬"), SortOrder: 9},
		{Name: "AI Design", Slug: "ai-design", Description: strPtr("AI-powered design, UI/UX, and prototyping tools"), Icon: strPtr("🎯"), SortOrder: 10},
	}

	for i := range categories {
		db.Where("slug = ?", categories[i].Slug).FirstOrCreate(&categories[i])
	}
	fmt.Printf("✅ %d categories seeded\n", len(categories))

	// Reload categories to get IDs
	var cats []models.Category
	db.Find(&cats)
	catMap := make(map[string]string)
	for _, c := range cats {
		catMap[c.Slug] = c.ID
	}

	// ─── AI Tools ────────────────────────────────────
	tools := []models.AiTool{
		{
			Name: "ChatGPT", Slug: "chatgpt",
			ShortDescription: strPtr("Advanced AI chatbot by OpenAI for conversations, writing, coding, and analysis"),
			FullDescription:  strPtr("ChatGPT is a state-of-the-art AI chatbot developed by OpenAI. It uses GPT-4 architecture to engage in natural conversations, write content, generate code, analyze data, and assist with a wide range of tasks. Available as a free tier with GPT-3.5 and premium GPT-4 access."),
			WebsiteURL: strPtr("https://chat.openai.com"), LogoURL: strPtr("https://upload.wikimedia.org/wikipedia/commons/0/04/ChatGPT_logo.svg"),
			PricingType: models.PricingFreemium, StartingPrice: floatPtr(20), Currency: "USD", BillingCycle: strPtr("month"),
			CategoryID: catMap["ai-chatbot"], Status: models.StatusPublished, IsFeatured: true,
			Tags: pq.StringArray{"chatbot", "gpt-4", "openai", "conversation", "writing"},
			Pros: pq.StringArray{"Highly versatile", "Strong reasoning", "Code generation", "Free tier available", "Plugin ecosystem"},
			Cons: pq.StringArray{"Can hallucinate", "Knowledge cutoff", "Rate limits on free tier"},
			UseCases: pq.StringArray{"Content writing", "Code assistance", "Research", "Brainstorming", "Translation"},
			RatingAverage: 4.7, RatingCount: 1250, ViewCount: 58000, ClickCount: 12000,
		},
		{
			Name: "Midjourney", Slug: "midjourney",
			ShortDescription: strPtr("AI art generator creating stunning images from text prompts via Discord"),
			FullDescription:  strPtr("Midjourney is a generative AI program that creates images from natural language descriptions. Known for its artistic quality and unique aesthetic, it operates through Discord and produces high-quality artwork, illustrations, and photorealistic images."),
			WebsiteURL: strPtr("https://midjourney.com"), LogoURL: strPtr("https://upload.wikimedia.org/wikipedia/commons/e/e6/Midjourney_Emblem.png"),
			PricingType: models.PricingPaid, StartingPrice: floatPtr(10), Currency: "USD", BillingCycle: strPtr("month"),
			CategoryID: catMap["ai-image"], Status: models.StatusPublished, IsFeatured: true,
			Tags: pq.StringArray{"image-generation", "art", "discord", "creative"},
			Pros: pq.StringArray{"Exceptional image quality", "Unique artistic style", "Active community", "Fast generation"},
			Cons: pq.StringArray{"No free tier", "Discord-only interface", "Learning curve for prompts"},
			UseCases: pq.StringArray{"Digital art", "Concept art", "Marketing visuals", "Illustration"},
			RatingAverage: 4.8, RatingCount: 890, ViewCount: 42000, ClickCount: 8500,
		},
		{
			Name: "GitHub Copilot", Slug: "github-copilot",
			ShortDescription: strPtr("AI pair programmer that suggests code completions in your IDE"),
			FullDescription:  strPtr("GitHub Copilot is an AI coding assistant that helps you write code faster. Powered by OpenAI Codex, it suggests whole lines or entire functions based on context, working across dozens of programming languages directly in your editor."),
			WebsiteURL: strPtr("https://github.com/features/copilot"),
			PricingType: models.PricingPaid, StartingPrice: floatPtr(10), Currency: "USD", BillingCycle: strPtr("month"),
			CategoryID: catMap["ai-coding"], Status: models.StatusPublished, IsFeatured: true,
			Tags: pq.StringArray{"coding", "ide", "github", "autocomplete", "developer"},
			Pros: pq.StringArray{"Great code suggestions", "Multi-language support", "IDE integration", "Speeds up development"},
			Cons: pq.StringArray{"Subscription required", "Sometimes suggests incorrect code", "Privacy concerns"},
			UseCases: pq.StringArray{"Code completion", "Test writing", "Documentation", "Learning new languages"},
			RatingAverage: 4.5, RatingCount: 720, ViewCount: 35000, ClickCount: 7200,
		},
		{
			Name: "Jasper AI", Slug: "jasper-ai",
			ShortDescription: strPtr("AI content platform for marketing teams to create on-brand content at scale"),
			FullDescription:  strPtr("Jasper is an AI content creation platform designed for marketing teams. It helps create blog posts, social media content, ad copy, emails, and more while maintaining brand voice consistency across all channels."),
			WebsiteURL: strPtr("https://jasper.ai"),
			PricingType: models.PricingPaid, StartingPrice: floatPtr(49), Currency: "USD", BillingCycle: strPtr("month"),
			CategoryID: catMap["ai-writing"], Status: models.StatusPublished,
			Tags: pq.StringArray{"writing", "marketing", "content", "copywriting", "brand"},
			Pros: pq.StringArray{"Brand voice consistency", "Many templates", "Team collaboration", "Multi-language"},
			Cons: pq.StringArray{"Expensive", "Output needs editing", "Learning curve"},
			UseCases: pq.StringArray{"Blog writing", "Ad copy", "Email marketing", "Social media"},
			RatingAverage: 4.3, RatingCount: 560, ViewCount: 28000, ClickCount: 5600,
		},
		{
			Name: "Runway ML", Slug: "runway-ml",
			ShortDescription: strPtr("AI-powered creative suite for video generation, editing, and visual effects"),
			FullDescription:  strPtr("Runway is an applied AI research company building next-generation creative tools. Their Gen-2 model can generate videos from text, images, or existing clips, making professional-quality video production accessible to everyone."),
			WebsiteURL: strPtr("https://runwayml.com"),
			PricingType: models.PricingFreemium, StartingPrice: floatPtr(12), Currency: "USD", BillingCycle: strPtr("month"),
			CategoryID: catMap["ai-video"], Status: models.StatusPublished, IsFeatured: true,
			Tags: pq.StringArray{"video", "generation", "editing", "creative", "gen-2"},
			Pros: pq.StringArray{"Text-to-video generation", "Professional quality", "Free credits to start", "Browser-based"},
			Cons: pq.StringArray{"Limited free credits", "Generation can be slow", "Short video clips"},
			UseCases: pq.StringArray{"Video creation", "Visual effects", "Content production", "Social media videos"},
			RatingAverage: 4.4, RatingCount: 430, ViewCount: 22000, ClickCount: 4400,
		},
		{
			Name: "Notion AI", Slug: "notion-ai",
			ShortDescription: strPtr("AI writing assistant built into Notion for notes, docs, and project management"),
			FullDescription:  strPtr("Notion AI is integrated directly into the Notion workspace, helping users write, brainstorm, summarize, and organize content. It works seamlessly with Notion's existing features like databases, wikis, and project management tools."),
			WebsiteURL: strPtr("https://notion.so/product/ai"),
			PricingType: models.PricingFreemium, StartingPrice: floatPtr(10), Currency: "USD", BillingCycle: strPtr("month"),
			CategoryID: catMap["ai-productivity"], Status: models.StatusPublished,
			Tags: pq.StringArray{"productivity", "writing", "notes", "workspace", "organization"},
			Pros: pq.StringArray{"Integrated into Notion", "Great for summarization", "Easy to use", "Affordable"},
			Cons: pq.StringArray{"Requires Notion subscription", "Limited standalone use", "Basic compared to ChatGPT"},
			UseCases: pq.StringArray{"Note summarization", "Meeting notes", "Content drafting", "Task organization"},
			RatingAverage: 4.2, RatingCount: 380, ViewCount: 19000, ClickCount: 3800,
		},
		{
			Name: "DALL-E 3", Slug: "dall-e-3",
			ShortDescription: strPtr("OpenAI's latest image generation model with improved accuracy and detail"),
			FullDescription:  strPtr("DALL-E 3 is OpenAI's most advanced image generation model, integrated into ChatGPT Plus. It excels at understanding nuanced prompts, generating text within images, and producing highly detailed, accurate visual content."),
			WebsiteURL: strPtr("https://openai.com/dall-e-3"),
			PricingType: models.PricingFreemium, StartingPrice: floatPtr(20), Currency: "USD", BillingCycle: strPtr("month"),
			CategoryID: catMap["ai-image"], Status: models.StatusPublished,
			Tags: pq.StringArray{"image-generation", "openai", "creative", "text-in-images"},
			Pros: pq.StringArray{"Excellent prompt understanding", "Text rendering in images", "ChatGPT integration", "High quality"},
			Cons: pq.StringArray{"Part of ChatGPT Plus", "Usage limits", "No standalone API pricing"},
			UseCases: pq.StringArray{"Marketing materials", "Blog illustrations", "Social media graphics", "Concept visualization"},
			RatingAverage: 4.6, RatingCount: 650, ViewCount: 31000, ClickCount: 6200,
		},
		{
			Name: "Claude", Slug: "claude",
			ShortDescription: strPtr("Anthropic's AI assistant known for safety, helpfulness, and long context windows"),
			FullDescription:  strPtr("Claude is an AI assistant by Anthropic, designed to be helpful, harmless, and honest. It offers one of the largest context windows available (200K tokens), making it excellent for analyzing long documents, writing, and complex reasoning tasks."),
			WebsiteURL: strPtr("https://claude.ai"),
			PricingType: models.PricingFreemium, StartingPrice: floatPtr(20), Currency: "USD", BillingCycle: strPtr("month"),
			CategoryID: catMap["ai-chatbot"], Status: models.StatusPublished, IsFeatured: true,
			Tags: pq.StringArray{"chatbot", "anthropic", "safety", "long-context", "reasoning"},
			Pros: pq.StringArray{"200K context window", "Strong reasoning", "Safer responses", "Great for documents"},
			Cons: pq.StringArray{"Smaller plugin ecosystem", "Sometimes overly cautious", "Limited image capabilities"},
			UseCases: pq.StringArray{"Document analysis", "Research", "Writing", "Code review", "Summarization"},
			RatingAverage: 4.6, RatingCount: 580, ViewCount: 33000, ClickCount: 6600,
		},
		{
			Name: "ElevenLabs", Slug: "elevenlabs",
			ShortDescription: strPtr("AI voice synthesis platform for realistic text-to-speech and voice cloning"),
			FullDescription:  strPtr("ElevenLabs provides state-of-the-art AI voice synthesis. Create natural-sounding voiceovers, clone voices, and generate speech in 29 languages. Used by content creators, developers, and enterprises for audio content production."),
			WebsiteURL: strPtr("https://elevenlabs.io"),
			PricingType: models.PricingFreemium, StartingPrice: floatPtr(5), Currency: "USD", BillingCycle: strPtr("month"),
			CategoryID: catMap["ai-audio"], Status: models.StatusPublished,
			Tags: pq.StringArray{"voice", "text-to-speech", "voice-cloning", "audio", "multilingual"},
			Pros: pq.StringArray{"Most realistic voices", "Voice cloning", "29 languages", "Easy API"},
			Cons: pq.StringArray{"Limited free tier", "Voice cloning ethics", "Character limits"},
			UseCases: pq.StringArray{"Voiceovers", "Audiobooks", "Podcasts", "Video narration", "Accessibility"},
			RatingAverage: 4.5, RatingCount: 420, ViewCount: 25000, ClickCount: 5000,
		},
		{
			Name: "Perplexity AI", Slug: "perplexity-ai",
			ShortDescription: strPtr("AI-powered search engine that provides cited, conversational answers"),
			FullDescription:  strPtr("Perplexity AI is an AI search engine that provides direct answers with citations. It combines real-time web search with large language models to deliver accurate, sourced responses to questions, making it a powerful research tool."),
			WebsiteURL: strPtr("https://perplexity.ai"),
			PricingType: models.PricingFreemium, StartingPrice: floatPtr(20), Currency: "USD", BillingCycle: strPtr("month"),
			CategoryID: catMap["ai-research"], Status: models.StatusPublished,
			Tags: pq.StringArray{"search", "research", "citations", "real-time", "knowledge"},
			Pros: pq.StringArray{"Cited sources", "Real-time data", "Clean interface", "Good free tier"},
			Cons: pq.StringArray{"Pro features limited", "Sometimes slow", "Not as creative as ChatGPT"},
			UseCases: pq.StringArray{"Research", "Fact-checking", "News monitoring", "Academic work"},
			RatingAverage: 4.4, RatingCount: 510, ViewCount: 27000, ClickCount: 5400,
		},
		{
			Name: "Cursor", Slug: "cursor",
			ShortDescription: strPtr("AI-first code editor built for pair programming with AI"),
			FullDescription:  strPtr("Cursor is an AI-first code editor forked from VS Code. It features integrated AI chat, code generation, multi-file editing, and intelligent code completion. Designed to make developers significantly more productive."),
			WebsiteURL: strPtr("https://cursor.com"),
			PricingType: models.PricingFreemium, StartingPrice: floatPtr(20), Currency: "USD", BillingCycle: strPtr("month"),
			CategoryID: catMap["ai-coding"], Status: models.StatusPublished, IsFeatured: true,
			Tags: pq.StringArray{"coding", "editor", "ide", "pair-programming", "developer"},
			Pros: pq.StringArray{"VS Code based", "Multi-file editing", "Great AI integration", "Tab completion"},
			Cons: pq.StringArray{"Subscription cost", "Can be resource-heavy", "Occasional bugs"},
			UseCases: pq.StringArray{"Code writing", "Debugging", "Refactoring", "Code review"},
			RatingAverage: 4.7, RatingCount: 340, ViewCount: 20000, ClickCount: 4000,
		},
		{
			Name: "Canva AI", Slug: "canva-ai",
			ShortDescription: strPtr("AI-powered design tools integrated into Canva for quick visual content creation"),
			FullDescription:  strPtr("Canva's AI suite includes Magic Design, text-to-image generation, background removal, Magic Write, and more. All integrated into Canva's familiar drag-and-drop interface, making professional design accessible to everyone."),
			WebsiteURL: strPtr("https://canva.com/ai"),
			PricingType: models.PricingFreemium, StartingPrice: floatPtr(13), Currency: "USD", BillingCycle: strPtr("month"),
			CategoryID: catMap["ai-design"], Status: models.StatusPublished,
			Tags: pq.StringArray{"design", "graphics", "templates", "marketing", "social-media"},
			Pros: pq.StringArray{"Easy to use", "Great templates", "AI image generation", "Team features"},
			Cons: pq.StringArray{"AI features need Pro plan", "Less control than Photoshop", "Template-dependent"},
			UseCases: pq.StringArray{"Social media graphics", "Presentations", "Marketing materials", "Logo design"},
			RatingAverage: 4.3, RatingCount: 480, ViewCount: 24000, ClickCount: 4800,
		},
	}

	for i := range tools {
		var existing models.AiTool
		if err := db.Where("slug = ?", tools[i].Slug).First(&existing).Error; err != nil {
			db.Create(&tools[i])
		}
	}
	fmt.Printf("✅ %d tools seeded\n", len(tools))

	// ─── Admin User ──────────────────────────────────
	svc := config.Load()
	_ = svc // admin is created by EnsureAdmin in main.go

	fmt.Println("\n🎉 Seed complete! Your AI Tools Directory has sample data.")
	fmt.Println("   Start the server: go run cmd/server/main.go")
}

func strPtr(s string) *string  { return &s }
func floatPtr(f float64) *float64 { return &f }
