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

func main() {
	port := getEnv("PORT", "8080")
	jwtSecret := getEnv("JWT_SECRET", "dev-secret-change-in-production")

	authProxy := mustReverseProxy(getEnv("AUTH_SERVICE_URL", "http://localhost:8081"))
	catalogProxy := mustReverseProxy(getEnv("CATALOG_SERVICE_URL", "http://localhost:8082"))
	orderProxy := mustReverseProxy(getEnv("ORDER_SERVICE_URL", "http://localhost:8083"))
	cartProxy := mustReverseProxy(getEnv("CART_SERVICE_URL", "http://localhost:8084"))
	paymentProxy := mustReverseProxy(getEnv("PAYMENT_SERVICE_URL", "http://localhost:8085"))
	shippingProxy := mustReverseProxy(getEnv("SHIPPING_SERVICE_URL", "http://localhost:8086"))

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"success":true,"data":{"service":"public-api-gateway","status":"ok"}}`))
	})

	// Public auth routes (login/register)
	mux.Handle("/api/v1/auth/", authMiddleware(jwtSecret, false, authProxy))
	// Catalog routes (GET public, POST requires auth)
	mux.Handle("/api/v1/products", authMiddleware(jwtSecret, false, catalogProxy))
	mux.Handle("/api/v1/products/", authMiddleware(jwtSecret, false, catalogProxy))
	// Order routes (requires valid JWT)
	mux.Handle("/api/v1/orders", authMiddleware(jwtSecret, true, orderProxy))
	mux.Handle("/api/v1/orders/", authMiddleware(jwtSecret, true, orderProxy))
	// Cart, Payment & Shipping routes (Phase 4)
	mux.Handle("/api/v1/cart", authMiddleware(jwtSecret, true, cartProxy))
	mux.Handle("/api/v1/cart/", authMiddleware(jwtSecret, true, cartProxy))
	mux.Handle("/api/v1/payments", authMiddleware(jwtSecret, true, paymentProxy))
	mux.Handle("/api/v1/payments/", authMiddleware(jwtSecret, true, paymentProxy))
	mux.Handle("/api/v1/shipping/", authMiddleware(jwtSecret, false, shippingProxy))

	handler := corsMiddleware(loggingMiddleware("public-api-gateway", mux))
	log.Printf("public-api-gateway listening on :%s", port)
	if err := http.ListenAndServe(":"+port, handler); err != nil {
		log.Fatalf("public-api-gateway failed: %v", err)
	}
}

func authMiddleware(secret string, required bool, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Prevent external callers from spoofing internal headers
		r.Header.Del("X-User-ID")
		r.Header.Del("X-User-Role")
		r.Header.Del("X-Admin-ID")

		authHeader := r.Header.Get("Authorization")
		if authHeader == "" {
			if required || r.Method == http.MethodPost && strings.HasPrefix(r.URL.Path, "/api/v1/products") {
				writeUnauthorized(w, "missing Authorization Bearer token")
				return
			}
			next.ServeHTTP(w, r)
			return
		}

		token := strings.TrimPrefix(authHeader, "Bearer ")
		c, ok := verifyHS256(token, secret)
		if !ok {
			writeUnauthorized(w, "invalid or expired token")
			return
		}

		r.Header.Set("X-User-ID", c.UserID)
		r.Header.Set("X-User-Role", c.Role)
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

func writeUnauthorized(w http.ResponseWriter, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusUnauthorized)
	_ = json.NewEncoder(w).Encode(map[string]interface{}{
		"success": false,
		"error":   map[string]string{"code": "UNAUTHORIZED", "message": msg},
	})
}

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Request-ID")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func loggingMiddleware(name string, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("[%s] %s %s (%s)", name, r.Method, r.URL.Path, time.Since(start))
	})
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
