package handlers

import (
	"net/http"
	"strconv"

	"github.com/ai-tools-directory/internal/services"
	"github.com/ai-tools-directory/internal/utils"
	"github.com/gin-gonic/gin"
)

func (h *Handler) CategoryList(c *gin.Context) {
	categories, _ := h.Svc.Category.GetAllCategories()
	seo := h.SEO.Meta("AI Tool Categories", "Browse AI tools by category.", "/categories", false, "", "")
	c.HTML(http.StatusOK, "categories.html", gin.H{
		"seo": seo, "categories": categories, "site": h.siteData(), "currentUser": h.currentUser(c),
	})
}

func (h *Handler) CategoryShow(c *gin.Context) {
	category, err := h.Svc.Category.GetCategoryBySlug(c.Param("slug"))
	if err != nil || category == nil {
		c.HTML(http.StatusNotFound, "error.html", gin.H{"Title": "Category Not Found", "Message": "This category does not exist.", "StatusCode": 404})
		return
	}
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	sort := c.DefaultQuery("sort", "popular")
	result, _ := h.Svc.Tool.GetTools(services.ToolFilter{Page: page, Limit: 12, Category: category.Slug, Sort: sort})
	pagination := utils.Paginate(page, 12, result.Total)

	title := "Best " + category.Name + " Tools"
	if category.MetaTitle != nil { title = *category.MetaTitle }
	desc := "Discover the best " + category.Name + " tools."
	if category.MetaDescription != nil { desc = *category.MetaDescription }

	seo := h.SEO.Meta(title, desc, "/categories/"+category.Slug, false, "", "")
	c.HTML(http.StatusOK, "category.html", gin.H{
		"seo": seo, "category": category, "tools": result.Tools,
		"pagination": pagination, "sort": sort,
		"site": h.siteData(), "currentUser": h.currentUser(c),
	})
}
