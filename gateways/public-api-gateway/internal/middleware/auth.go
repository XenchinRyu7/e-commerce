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

const PublicAudience = "public"

type Claims struct {
	UserID      string   `json:"sub"`
	Email       string   `json:"email"`
	Role        string   `json:"role"`
	ShopID      string   `json:"shop_id,omitempty"`
	ShopRole    string   `json:"shop_role,omitempty"`
	Permissions []string `json:"permissions,omitempty"`
	Audience    string   `json:"aud"`
	Exp         int64    `json:"exp"`
}

func Auth(secret string, required bool, next http.Handler) http.Handler {
	return authGuard(secret, required, "", next)
}

// RequirePermission enforces authentication and verifies that the caller's JWT carries the required permission.
func RequirePermission(secret, permission string, next http.Handler) http.Handler {
	return authGuard(secret, true, permission, next)
}

func authGuard(secret string, required bool, requiredPerm string, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Always strip spoofable identity/RBAC headers before evaluating the token.
		r.Header.Del("X-User-ID")
		r.Header.Del("X-User-Role")
		r.Header.Del("X-Shop-ID")
		r.Header.Del("X-Shop-Role")
		r.Header.Del("X-User-Permissions")
		r.Header.Del("X-Admin-ID")
		r.Header.Del("X-Admin-Role")
		r.Header.Del("X-Admin-Permissions")

		authHeader := r.Header.Get("Authorization")
		if authHeader == "" {
			if required {
				writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing Authorization Bearer token")
				return
			}
			next.ServeHTTP(w, r)
			return
		}

		token := strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
		c, ok := verifyHS256(token, secret)
		if !ok {
			writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "invalid or expired public token")
			return
		}

		if requiredPerm != "" && !hasPermission(c.Permissions, requiredPerm) {
			writeError(w, http.StatusForbidden, "FORBIDDEN", "missing required permission: "+requiredPerm)
			return
		}

		r.Header.Set("X-User-ID", c.UserID)
		r.Header.Set("X-User-Role", c.Role)
		if c.ShopID != "" {
			r.Header.Set("X-Shop-ID", c.ShopID)
		}
		if c.ShopRole != "" {
			r.Header.Set("X-Shop-Role", c.ShopRole)
		}
		if len(c.Permissions) > 0 {
			r.Header.Set("X-User-Permissions", strings.Join(c.Permissions, ","))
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
	if c.Audience != PublicAudience {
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
