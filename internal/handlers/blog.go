package handlers

import (
	"net/http"
	"strconv"

	"github.com/ai-tools-directory/internal/utils"
	"github.com/gin-gonic/gin"
)

func (h *Handler) BlogIndex(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	result, _ := h.Svc.Blog.GetPublishedPosts(page, 10)
	pagination := utils.Paginate(page, 10, result.Total)
	seo := h.SEO.Meta("AI Tools Blog", "Latest articles, guides, and reviews about AI tools.", "/blog", false, "", "")
	c.HTML(http.StatusOK, "blog.html", gin.H{
		"seo": seo, "posts": result.Posts, "pagination": pagination,
		"site": h.siteData(), "currentUser": h.currentUser(c),
	})
}

func (h *Handler) BlogShow(c *gin.Context) {
	post, err := h.Svc.Blog.GetPostBySlug(c.Param("slug"))
	if err != nil || post.Status != "PUBLISHED" {
		c.HTML(http.StatusNotFound, "error.html", gin.H{"Title": "Post Not Found", "Message": "This blog post does not exist.", "StatusCode": 404})
		return
	}
	relatedPosts, _ := h.Svc.Blog.GetRelatedPosts(post, 3)
	title := post.Title
	if post.MetaTitle != nil { title = *post.MetaTitle }
	desc := ""
	if post.Excerpt != nil { desc = *post.Excerpt }
	if post.MetaDescription != nil { desc = *post.MetaDescription }
	ogImage := ""
	if post.CoverImage != nil { ogImage = *post.CoverImage }

	seo := h.SEO.Meta(title, desc, "/blog/"+post.Slug, false, ogImage, "article")
	c.HTML(http.StatusOK, "blog_detail.html", gin.H{
		"seo": seo, "post": post, "relatedPosts": relatedPosts,
		"site": h.siteData(), "currentUser": h.currentUser(c),
	})
}
