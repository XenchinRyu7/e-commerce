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

	// Identity & Shop Membership routes
	mux.Handle("POST /api/v1/auth/register", middleware.Auth(jwtSecret, false, authProxy))
	mux.Handle("POST /api/v1/auth/login", middleware.Auth(jwtSecret, false, authProxy))
	mux.Handle("GET /api/v1/auth/me", middleware.Auth(jwtSecret, true, authProxy))
	mux.Handle("POST /api/v1/auth/open-shop", middleware.Auth(jwtSecret, true, authProxy))
	mux.Handle("POST /api/v1/auth/upgrade-mitra", middleware.Auth(jwtSecret, true, authProxy))
	mux.Handle("POST /api/v1/auth/switch-shop", middleware.Auth(jwtSecret, true, authProxy))

	mux.Handle("GET /api/v1/shops/{shop_id}/members", middleware.Auth(jwtSecret, true, authProxy))
	mux.Handle("POST /api/v1/shops/{shop_id}/members", middleware.RequirePermission(jwtSecret, "shop:members:manage", authProxy))
	mux.Handle("PATCH /api/v1/shops/{shop_id}/members/{member_id}", middleware.RequirePermission(jwtSecret, "shop:members:manage", authProxy))
	mux.Handle("DELETE /api/v1/shops/{shop_id}/members/{member_id}", middleware.RequirePermission(jwtSecret, "shop:members:manage", authProxy))

	// Public Catalog & Seller Catalog routes
	mux.Handle("GET /api/v1/products", middleware.Auth(jwtSecret, false, catalogProxy))
	mux.Handle("GET /api/v1/products/{id}", middleware.Auth(jwtSecret, false, catalogProxy))
	mux.Handle("POST /api/v1/products", middleware.RequirePermission(jwtSecret, "shop:catalog:write", catalogProxy))

	mux.Handle("GET /api/v1/seller/products", middleware.RequirePermission(jwtSecret, "shop:catalog:read", catalogProxy))
	mux.Handle("POST /api/v1/seller/products", middleware.RequirePermission(jwtSecret, "shop:catalog:write", catalogProxy))
	mux.Handle("PATCH /api/v1/seller/products/{id}", middleware.RequirePermission(jwtSecret, "shop:catalog:write", catalogProxy))
	mux.Handle("DELETE /api/v1/seller/products/{id}", middleware.RequirePermission(jwtSecret, "shop:catalog:write", catalogProxy))

	// Backward-compatible Mitra product aliases
	mux.Handle("GET /api/v1/mitra/products", middleware.RequirePermission(jwtSecret, "shop:catalog:read", catalogProxy))
	mux.Handle("PATCH /api/v1/mitra/products/{id}", middleware.RequirePermission(jwtSecret, "shop:catalog:write", catalogProxy))
	mux.Handle("DELETE /api/v1/mitra/products/{id}", middleware.RequirePermission(jwtSecret, "shop:catalog:write", catalogProxy))

	// Seller Order Management routes (Owner, Warehouse Admin; Chat Admin read-only)
	mux.Handle("GET /api/v1/seller/orders", middleware.RequirePermission(jwtSecret, "shop:orders:read", orderProxy))
	mux.Handle("PATCH /api/v1/seller/orders/{id}/status", middleware.RequirePermission(jwtSecret, "shop:orders:write", orderProxy))
	mux.Handle("GET /api/v1/mitra/orders", middleware.RequirePermission(jwtSecret, "shop:orders:read", orderProxy))
	mux.Handle("PATCH /api/v1/mitra/orders/{id}/status", middleware.RequirePermission(jwtSecret, "shop:orders:write", orderProxy))

	// Buyer Order, Cart, Payment & Shipping routes
	mux.Handle("GET /api/v1/orders", middleware.Auth(jwtSecret, true, orderProxy))
	mux.Handle("POST /api/v1/orders", middleware.Auth(jwtSecret, true, orderProxy))
	mux.Handle("PATCH /api/v1/orders/{id}/status", middleware.Auth(jwtSecret, true, orderProxy))

	mux.Handle("/api/v1/cart", middleware.Auth(jwtSecret, true, cartProxy))
	mux.Handle("/api/v1/cart/", middleware.Auth(jwtSecret, true, cartProxy))
	mux.Handle("/api/v1/payments", middleware.Auth(jwtSecret, true, paymentProxy))
	mux.Handle("/api/v1/payments/", middleware.Auth(jwtSecret, true, paymentProxy))

	mux.Handle("GET /api/v1/shipping/rates", middleware.Auth(jwtSecret, false, shippingProxy))
	mux.Handle("GET /api/v1/shipping/shipments", middleware.Auth(jwtSecret, true, shippingProxy))
	mux.Handle("POST /api/v1/shipping/shipments", middleware.Auth(jwtSecret, true, shippingProxy))
	mux.Handle("POST /api/v1/seller/shipping/shipments", middleware.RequirePermission(jwtSecret, "shop:shipping:write", shippingProxy))

	return middleware.CORS(middleware.Logger("public-api-gateway", mux))
}

func mustProxy(rawURL string) *httputil.ReverseProxy {
	target, err := url.Parse(rawURL)
	if err != nil {
		log.Fatalf("invalid upstream url %q: %v", rawURL, err)
	}
	return httputil.NewSingleHostReverseProxy(target)
}
