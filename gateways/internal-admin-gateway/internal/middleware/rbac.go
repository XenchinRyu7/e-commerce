package middleware

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"log"
	"net/http"
	"strings"
	"time"
)

type Claims struct {
	UserID string `json:"sub"`
	Email  string `json:"email"`
	Role   string `json:"role"`
	Exp    int64  `json:"exp"`
}

var allowedAdminRoles = map[string]bool{
	"SUPER_ADMIN": true,
	"MODERATOR":   true,
	"CS_AGENT":    true,
}

func AdminRBAC(secret string, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		r.Header.Del("X-Admin-ID")

		authHeader := r.Header.Get("Authorization")
		if authHeader == "" {
			writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing internal SSO/Bearer token")
			return
		}

		c, ok := verifyHS256(strings.TrimPrefix(authHeader, "Bearer "), secret)
		if !ok {
			writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "invalid or expired token")
			return
		}
		if !allowedAdminRoles[c.Role] {
			writeError(w, http.StatusForbidden, "FORBIDDEN", "internal back-office role required")
			return
		}

		r.Header.Set("X-Admin-ID", c.UserID)
		r.Header.Set("X-Admin-Role", c.Role)
		log.Printf("[AUDIT_GATEWAY] admin_id=%s role=%s method=%s path=%s", c.UserID, c.Role, r.Method, r.URL.Path)
		next.ServeHTTP(w, r)
	})
}

func verifyHS256(token, secret string) (*Claims, bool) {
	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return nil, false
	}
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(parts[0] + "." + parts[1]))
	expected := base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
	if !hmac.Equal([]byte(parts[2]), []byte(expected)) {
		return nil, false
	}
	raw, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return nil, false
	}
	var c Claims
	if err := json.Unmarshal(raw, &c); err != nil {
		return nil, false
	}
	if c.Exp > 0 && time.Now().Unix() > c.Exp {
		return nil, false
	}
	return &c, true
}

func writeError(w http.ResponseWriter, status int, code, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(map[string]interface{}{
		"success": false,
		"error":   map[string]string{"code": code, "message": msg},
	})
}
