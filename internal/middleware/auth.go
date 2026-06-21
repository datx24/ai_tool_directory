package middleware

import (
	"encoding/gob"
	"net/http"

	"github.com/ai-tools-directory/internal/services"
	"github.com/gin-contrib/sessions"
	"github.com/gin-gonic/gin"
)

func init() {
	// Register SessionUser type for session serialization
	gob.Register(&services.SessionUser{})
}

const SessionUserKey = "user"

// GetSessionUser retrieves the current user from session.
func GetSessionUser(c *gin.Context) *services.SessionUser {
	session := sessions.Default(c)
	val := session.Get(SessionUserKey)
	if val == nil { return nil }
	user, ok := val.(*services.SessionUser)
	if !ok { return nil }
	return user
}

// SetSessionUser stores user in session.
func SetSessionUser(c *gin.Context, user *services.SessionUser) {
	session := sessions.Default(c)
	session.Set(SessionUserKey, user)
	session.Save()
}

// ClearSession destroys the session.
func ClearSession(c *gin.Context) {
	session := sessions.Default(c)
	session.Clear()
	session.Save()
}

// AttachUser makes the current user available to templates.
func AttachUser() gin.HandlerFunc {
	return func(c *gin.Context) {
		user := GetSessionUser(c)
		c.Set("currentUser", user)
		c.Next()
	}
}

// IsAuthenticated requires a logged-in user.
func IsAuthenticated() gin.HandlerFunc {
	return func(c *gin.Context) {
		user := GetSessionUser(c)
		if user == nil {
			c.Redirect(http.StatusFound, "/login?redirect="+c.Request.URL.Path)
			c.Abort()
			return
		}
		c.Next()
	}
}

// IsAdmin requires ADMIN or EDITOR role.
func IsAdmin() gin.HandlerFunc {
	return func(c *gin.Context) {
		user := GetSessionUser(c)
		if user == nil || (user.Role != "ADMIN" && user.Role != "EDITOR") {
			c.HTML(http.StatusForbidden, "error.html", gin.H{
				"Title": "Access Denied", "Message": "You do not have permission.",
				"StatusCode": 403,
			})
			c.Abort()
			return
		}
		c.Next()
	}
}
