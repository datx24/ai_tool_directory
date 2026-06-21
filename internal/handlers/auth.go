package handlers

import (
	"net/http"

	"github.com/ai-tools-directory/internal/middleware"
	"github.com/gin-gonic/gin"
)

func (h *Handler) ShowLogin(c *gin.Context) {
	seo := h.SEO.Meta("Log In", "", "/login", true, "", "")
	c.HTML(http.StatusOK, "login.html", gin.H{
		"seo": seo, "redirect": c.DefaultQuery("redirect", "/"),
		"site": h.siteData(), "currentUser": h.currentUser(c),
	})
}

func (h *Handler) Login(c *gin.Context) {
	email := c.PostForm("email")
	password := c.PostForm("password")
	redirect := c.DefaultPostForm("redirect", "/")

	if email == "" || password == "" {
		c.HTML(http.StatusOK, "login.html", gin.H{
			"seo": h.SEO.Meta("Log In", "", "/login", true, "", ""),
			"error": "Please provide email and password.", "redirect": redirect,
			"site": h.siteData(), "currentUser": h.currentUser(c),
		})
		return
	}

	user, err := h.Svc.Auth.Login(email, password)
	if err != nil {
		c.HTML(http.StatusOK, "login.html", gin.H{
			"seo": h.SEO.Meta("Log In", "", "/login", true, "", ""),
			"error": err.Error(), "redirect": redirect,
			"site": h.siteData(), "currentUser": h.currentUser(c),
		})
		return
	}

	middleware.SetSessionUser(c, user)
	c.Redirect(http.StatusFound, redirect)
}

func (h *Handler) ShowRegister(c *gin.Context) {
	seo := h.SEO.Meta("Sign Up", "", "/register", true, "", "")
	c.HTML(http.StatusOK, "register.html", gin.H{
		"seo": seo, "site": h.siteData(), "currentUser": h.currentUser(c),
	})
}

func (h *Handler) Register(c *gin.Context) {
	name := c.PostForm("name")
	email := c.PostForm("email")
	password := c.PostForm("password")
	confirm := c.PostForm("confirmPassword")

	if name == "" || email == "" || password == "" {
		c.HTML(http.StatusOK, "register.html", gin.H{
			"seo": h.SEO.Meta("Sign Up", "", "/register", true, "", ""),
			"error": "Please fill in all fields.", "site": h.siteData(), "currentUser": h.currentUser(c),
		})
		return
	}
	if password != confirm {
		c.HTML(http.StatusOK, "register.html", gin.H{
			"seo": h.SEO.Meta("Sign Up", "", "/register", true, "", ""),
			"error": "Passwords do not match.", "site": h.siteData(), "currentUser": h.currentUser(c),
		})
		return
	}
	if len(password) < 8 {
		c.HTML(http.StatusOK, "register.html", gin.H{
			"seo": h.SEO.Meta("Sign Up", "", "/register", true, "", ""),
			"error": "Password must be at least 8 characters.", "site": h.siteData(), "currentUser": h.currentUser(c),
		})
		return
	}

	user, err := h.Svc.Auth.Register(name, email, password)
	if err != nil {
		c.HTML(http.StatusOK, "register.html", gin.H{
			"seo": h.SEO.Meta("Sign Up", "", "/register", true, "", ""),
			"error": err.Error(), "site": h.siteData(), "currentUser": h.currentUser(c),
		})
		return
	}

	middleware.SetSessionUser(c, user)
	c.Redirect(http.StatusFound, "/")
}

func (h *Handler) Logout(c *gin.Context) {
	middleware.ClearSession(c)
	c.Redirect(http.StatusFound, "/")
}
