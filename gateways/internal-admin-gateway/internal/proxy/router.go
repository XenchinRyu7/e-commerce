package proxy

import (
	"log"
	"net/http"
	"net/http/httputil"
	"net/url"

	"internal-admin-gateway/internal/middleware"
)

func NewRouter(jwtSecret, catalogURL, orderURL string) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"success":true,"data":{"service":"internal-admin-gateway","status":"ok"}}`))
	})

	catalogProxy := mustProxy(catalogURL)
	orderProxy := mustProxy(orderURL)

	mux.Handle("/internal/v1/products/", middleware.AdminRBAC(jwtSecret, catalogProxy))
	mux.Handle("/api/v1/orders/", middleware.AdminRBAC(jwtSecret, orderProxy))
	return mux
}

func mustProxy(rawURL string) *httputil.ReverseProxy {
	target, err := url.Parse(rawURL)
	if err != nil {
		log.Fatalf("invalid upstream url %q: %v", rawURL, err)
	}
	return httputil.NewSingleHostReverseProxy(target)
}
