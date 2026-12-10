package proxy

import (
	"log"
	"net/http"
	"net/http/httputil"
	"net/url"

	"public-api-gateway/internal/middleware"
)

type Upstreams struct {
	Auth     string
	Catalog  string
	Order    string
	Cart     string
	Payment  string
	Shipping string
}

func NewRouter(jwtSecret string, up Upstreams) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"success":true,"data":{"service":"public-api-gateway","status":"ok"}}`))
	})

	authProxy := mustProxy(up.Auth)
	catalogProxy := mustProxy(up.Catalog)
	orderProxy := mustProxy(up.Order)
	cartProxy := mustProxy(up.Cart)
	paymentProxy := mustProxy(up.Payment)
	shippingProxy := mustProxy(up.Shipping)

	mux.Handle("/api/v1/auth/", middleware.Auth(jwtSecret, false, authProxy))
	mux.Handle("/api/v1/products", middleware.Auth(jwtSecret, false, catalogProxy))
	mux.Handle("/api/v1/products/", middleware.Auth(jwtSecret, false, catalogProxy))
	mux.Handle("/api/v1/mitra/products", middleware.Auth(jwtSecret, true, catalogProxy))
	mux.Handle("/api/v1/mitra/products/", middleware.Auth(jwtSecret, true, catalogProxy))
	mux.Handle("/api/v1/mitra/orders", middleware.Auth(jwtSecret, true, orderProxy))
	mux.Handle("/api/v1/mitra/orders/", middleware.Auth(jwtSecret, true, orderProxy))
	mux.Handle("/api/v1/orders", middleware.Auth(jwtSecret, true, orderProxy))
	mux.Handle("/api/v1/orders/", middleware.Auth(jwtSecret, true, orderProxy))
	mux.Handle("/api/v1/cart", middleware.Auth(jwtSecret, true, cartProxy))
	mux.Handle("/api/v1/cart/", middleware.Auth(jwtSecret, true, cartProxy))
	mux.Handle("/api/v1/payments", middleware.Auth(jwtSecret, true, paymentProxy))
	mux.Handle("/api/v1/payments/", middleware.Auth(jwtSecret, true, paymentProxy))
	mux.Handle("/api/v1/shipping/", middleware.Auth(jwtSecret, false, shippingProxy))

	return middleware.CORS(middleware.Logger("public-api-gateway", mux))
}

func mustProxy(rawURL string) *httputil.ReverseProxy {
	target, err := url.Parse(rawURL)
	if err != nil {
		log.Fatalf("invalid upstream url %q: %v", rawURL, err)
	}
	return httputil.NewSingleHostReverseProxy(target)
}
