package middleware

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"strings"
	"time"
)

const InternalAudience = "internal"

type Claims struct {
	Subject           string   `json:"sub"`
	Email             string   `json:"email"`
	Role              string   `json:"role"`
	Permissions       []string `json:"permissions,omitempty"`
	AllowedDashboards []string `json:"allowed_dashboards,omitempty"`
	Audience          string   `json:"aud"`
	Expiry            int64    `json:"exp"`
}

// StaffAuth verifies an internal staff token (signed by internal-iam-service with INTERNAL_JWT_SECRET)
// and enforces allowed roles plus an optional granular permission scope for the route.
// Public user tokens use a different secret and carry aud="public", so they are always rejected here.
func StaffAuth(secret string, allowed []string, requiredPerm string, next http.Handler) http.Handler {
	allow := make(map[string]bool, len(allowed))
	for _, r := range allowed {
		allow[r] = true
	}

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		r.Header.Del("X-Admin-ID")
		r.Header.Del("X-Admin-Role")
		r.Header.Del("X-Admin-Permissions")
		r.Header.Del("X-User-ID")
		r.Header.Del("X-User-Role")
		r.Header.Del("X-Shop-ID")
		r.Header.Del("X-Shop-Role")
		r.Header.Del("X-User-Permissions")

		raw := strings.TrimSpace(strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer "))
		if raw == "" {
			WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing staff token")
			return
		}
		c, ok := verify(raw, secret)
		if !ok {
			WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", "invalid or expired staff token")
			return
		}
		if len(allow) > 0 && !allow[c.Role] {
			WriteError(w, http.StatusForbidden, "FORBIDDEN", "role "+c.Role+" is not allowed for this action")
			return
		}
		if requiredPerm != "" && !hasPermission(c.Permissions, requiredPerm) {
			WriteError(w, http.StatusForbidden, "FORBIDDEN", "missing required permission: "+requiredPerm)
			return
		}

		r.Header.Set("X-Admin-ID", c.Subject)
		r.Header.Set("X-Admin-Role", c.Role)
		if len(c.Permissions) > 0 {
			r.Header.Set("X-Admin-Permissions", strings.Join(c.Permissions, ","))
		}
		next.ServeHTTP(w, r)
	})
}

func hasPermission(perms []string, target string) bool {
	for _, p := range perms {
		if p == target {
			return true
		}
	}
	return false
}

func verify(token, secret string) (*Claims, bool) {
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
	body, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return nil, false
	}
	var c Claims
	if err := json.Unmarshal(body, &c); err != nil {
		return nil, false
	}
	if c.Audience != InternalAudience || (c.Expiry > 0 && time.Now().Unix() > c.Expiry) {
		return nil, false
	}
	return &c, true
}

func WriteError(w http.ResponseWriter, status int, code, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(map[string]interface{}{
		"success": false,
		"error":   map[string]string{"code": code, "message": msg},
	})
}
