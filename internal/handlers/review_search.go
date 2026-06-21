package handlers

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/ai-tools-directory/internal/middleware"
	"github.com/ai-tools-directory/internal/models"
	"github.com/ai-tools-directory/internal/services"
	"github.com/gin-gonic/gin"
	"github.com/lib/pq"
)

func (h *Handler) ReviewForm(c *gin.Context) {
	tool, err := h.Svc.Tool.GetToolBySlug(c.Param("slug"))
	if err != nil || tool.Status != "PUBLISHED" {
		c.HTML(http.StatusNotFound, "error.html", gin.H{"Title": "Tool Not Found", "Message": "This tool does not exist.", "StatusCode": 404})
		return
	}
	c.HTML(http.StatusOK, "review_form.html", gin.H{
		"tool": tool, "site": h.siteData(), "currentUser": h.currentUser(c),
	})
}

func (h *Handler) ReviewSubmit(c *gin.Context) {
	tool, err := h.Svc.Tool.GetToolBySlug(c.Param("slug"))
	if err != nil || tool.Status != "PUBLISHED" {
		c.HTML(http.StatusNotFound, "error.html", gin.H{"Title": "Tool Not Found", "Message": "This tool does not exist.", "StatusCode": 404})
		return
	}

	rating, _ := strconv.Atoi(c.PostForm("rating"))
	title := c.PostForm("title")
	content := c.PostForm("content")

	if rating == 0 || title == "" || content == "" {
		c.Redirect(http.StatusFound, "/tools/"+tool.Slug+"/review")
		return
	}

	prosArr := pq.StringArray(filterEmpty(strings.Split(c.PostForm("pros"), "\n")))
	consArr := pq.StringArray(filterEmpty(strings.Split(c.PostForm("cons"), "\n")))

	user := middleware.GetSessionUser(c)
	review := &models.Review{
		ToolID: tool.ID, UserID: user.ID, Rating: rating,
		Title: title, Content: content, Pros: prosArr, Cons: consArr,
	}

	if err := h.Svc.Review.SubmitReview(review); err != nil {
		if strings.Contains(err.Error(), "already reviewed") {
			c.Redirect(http.StatusFound, "/tools/"+tool.Slug)
			return
		}
		h.serverError(c, err)
		return
	}

	c.Redirect(http.StatusFound, "/tools/"+tool.Slug)
}

func (h *Handler) Search(c *gin.Context) {
	q := strings.TrimSpace(c.Query("q"))
	if q == "" {
		c.HTML(http.StatusOK, "search.html", gin.H{
			"q": "", "tools": nil, "posts": nil, "totalTools": 0, "totalPosts": 0,
			"site": h.siteData(), "currentUser": h.currentUser(c),
		})
		return
	}

	toolResult, _ := h.Svc.Tool.GetTools(services.ToolFilter{Search: q, Limit: 20})
	matchingPosts, _ := h.Svc.Blog.SearchPosts(q, 10)

	go h.Svc.Analytics.LogSearchQuery(q, int(toolResult.Total)+len(matchingPosts), c.ClientIP())

	seo := h.SEO.Meta("Search: "+q, "Search results for \""+q+"\".", "/search?q="+q, true, "", "")
	c.HTML(http.StatusOK, "search.html", gin.H{
		"seo": seo, "q": q, "tools": toolResult.Tools, "posts": matchingPosts,
		"totalTools": toolResult.Total, "totalPosts": len(matchingPosts),
		"site": h.siteData(), "currentUser": h.currentUser(c),
	})
}

func filterEmpty(items []string) []string {
	result := make([]string, 0)
	for _, item := range items {
		if s := strings.TrimSpace(item); s != "" {
			result = append(result, s)
		}
	}
	return result
}
