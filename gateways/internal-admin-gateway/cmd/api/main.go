package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"log"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"strings"
	"time"
)

type claims struct {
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

func main() {
	port := getEnv("PORT", "8090")
	jwtSecret := getEnv("JWT_SECRET", "dev-secret-change-in-production")

	catalogProxy := mustReverseProxy(getEnv("CATALOG_SERVICE_URL", "http://localhost:8082"))
	orderProxy := mustReverseProxy(getEnv("ORDER_SERVICE_URL", "http://localhost:8083"))

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"success":true,"data":{"service":"internal-admin-gateway","status":"ok"}}`))
	})

	// Back-office routes (only exposed via VPN / Zero-Trust internal ingress)
	mux.Handle("/internal/v1/products/", adminRBACMiddleware(jwtSecret, catalogProxy))
	mux.Handle("/api/v1/orders/", adminRBACMiddleware(jwtSecret, orderProxy))

	log.Printf("internal-admin-gateway listening on :%s", port)
	if err := http.ListenAndServe(":"+port, mux); err != nil {
		log.Fatalf("internal-admin-gateway failed: %v", err)
	}
}

func adminRBACMiddleware(secret string, next http.Handler) http.Handler {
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

func verifyHS256(token, secret string) (*claims, bool) {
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
	var c claims
	if err := json.Unmarshal(raw, &c); err != nil {
		return nil, false
	}
	if c.Exp > 0 && time.Now().Unix() > c.Exp {
		return nil, false
	}
	return &c, true
}

func mustReverseProxy(rawURL string) *httputil.ReverseProxy {
	target, err := url.Parse(rawURL)
	if err != nil {
		log.Fatalf("invalid upstream url %q: %v", rawURL, err)
	}
	return httputil.NewSingleHostReverseProxy(target)
}

func writeError(w http.ResponseWriter, status int, code, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(map[string]interface{}{
		"success": false,
		"error":   map[string]string{"code": code, "message": msg},
	})
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
