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

type Claims struct {
	UserID string `json:"sub"`
	Email  string `json:"email"`
	Role   string `json:"role"`
	Exp    int64  `json:"exp"`
}

func Auth(secret string, required bool, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		r.Header.Del("X-User-ID")
		r.Header.Del("X-User-Role")
		r.Header.Del("X-Admin-ID")

		authHeader := r.Header.Get("Authorization")
		if authHeader == "" {
			if required || (r.Method == http.MethodPost && strings.HasPrefix(r.URL.Path, "/api/v1/products")) {
				writeUnauthorized(w, "missing Authorization Bearer token")
				return
			}
			next.ServeHTTP(w, r)
			return
		}

		c, ok := verifyHS256(strings.TrimPrefix(authHeader, "Bearer "), secret)
		if !ok {
			writeUnauthorized(w, "invalid or expired token")
			return
		}

		r.Header.Set("X-User-ID", c.UserID)
		r.Header.Set("X-User-Role", c.Role)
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

func writeUnauthorized(w http.ResponseWriter, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusUnauthorized)
	_ = json.NewEncoder(w).Encode(map[string]interface{}{
		"success": false,
		"error":   map[string]string{"code": "UNAUTHORIZED", "message": msg},
	})
}
