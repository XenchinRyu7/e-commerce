package proxy

import (
	"log"
	"net/http"
	"net/http/httputil"
	"net/url"
	"time"

	"internal-admin-gateway/internal/audit"
	"internal-admin-gateway/internal/middleware"
	"internal-admin-gateway/internal/monitor"
)

type Upstreams struct {
	IAM           string
	Auth          string
	Catalog       string
	Order         string
	Cart          string
	Payment       string
	Shipping      string
	PublicGateway string
}

const (
	superAdmin    = "SUPER_ADMIN"
	csAgent       = "CS_AGENT"
	trustSafety   = "TRUST_SAFETY"
	fraudRisk     = "FRAUD_RISK"
	financeOps    = "FINANCE_OPS"
	categoryMerch = "CATEGORY_MERCH"
	logisticsOps  = "LOGISTICS_OPS"
)

var anyStaff = []string{
	superAdmin,
	csAgent,
	trustSafety,
	fraudRisk,
	financeOps,
	categoryMerch,
	logisticsOps,
}

func NewRouter(secret string, up Upstreams) http.Handler {
	iam := mustProxy(up.IAM)
	authSvc := mustProxy(up.Auth)
	catalog := mustProxy(up.Catalog)
	order := mustProxy(up.Order)
	payment := mustProxy(up.Payment)
	shipping := mustProxy(up.Shipping)
	rec := audit.NewRecorder(up.IAM)

	guard := func(roles []string, perm string, h http.Handler) http.Handler {
		return middleware.StaffAuth(secret, roles, perm, rec.Wrap(h))
	}

	healthTargets := []monitor.ServiceTarget{
		{Name: "public-api-gateway", Zone: "DMZ", URL: up.PublicGateway},
		{Name: "auth-service", Zone: "DMZ", URL: up.Auth},
		{Name: "internal-iam-service", Zone: "INTERNAL", URL: up.IAM},
		{Name: "product-catalog-service", Zone: "CORE", URL: up.Catalog},
		{Name: "cart-service", Zone: "CORE", URL: up.Cart},
		{Name: "order-service", Zone: "CORE", URL: up.Order},
		{Name: "payment-service", Zone: "FINTECH", URL: up.Payment},
		{Name: "shipping-service", Zone: "LOGISTICS", URL: up.Shipping},
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"success":true,"data":{"service":"internal-admin-gateway","status":"ok"}}`))
	})

	// Staff identity & RBAC Governance (Super Admin / SSO for all internal dashboards)
	mux.Handle("POST /internal/v1/auth/login", iam)
	mux.Handle("GET /internal/v1/auth/me", guard(anyStaff, "", iam))
	mux.Handle("GET /internal/v1/rbac/matrix", guard(anyStaff, "", iam))
	mux.Handle("GET /internal/v1/staff", guard([]string{superAdmin}, "staff:manage", iam))
	mux.Handle("POST /internal/v1/staff", guard([]string{superAdmin}, "staff:manage", iam))
	mux.Handle("PATCH /internal/v1/staff/{id}/status", guard([]string{superAdmin}, "staff:manage", iam))
	mux.Handle("PATCH /internal/v1/staff/{id}/role", guard([]string{superAdmin}, "staff:manage", iam))
	mux.Handle("GET /internal/v1/audit-logs", guard([]string{superAdmin}, "audit:read", iam))

	// System health & latency monitor (all 7 internal roles)
	mux.Handle("GET /internal/v1/system/health", guard(anyStaff, "system:health:read", monitor.HealthHandler(healthTargets)))

	// Fraud & Risk / Trust & Safety: External Users & Shops Governance
	mux.Handle("GET /internal/v1/users", guard([]string{superAdmin, fraudRisk, csAgent, trustSafety}, "users:read", authSvc))
	mux.Handle("PATCH /internal/v1/users/{id}/status", guard([]string{superAdmin, fraudRisk}, "users:freeze", authSvc))
	mux.Handle("GET /internal/v1/shops", guard([]string{superAdmin, trustSafety, fraudRisk, categoryMerch}, "shops:read", authSvc))
	mux.Handle("PATCH /internal/v1/shops/{id}/status", guard([]string{superAdmin, trustSafety, fraudRisk}, "shops:moderate", authSvc))

	// Trust & Safety (Moderation) + Category / Campaign & Merchandising
	mux.Handle("GET /internal/v1/products", guard([]string{superAdmin, trustSafety, categoryMerch, csAgent}, "catalog:read", catalog))
	mux.Handle("PATCH /internal/v1/products/{id}/moderate", guard([]string{superAdmin, trustSafety}, "catalog:moderate", catalog))
	mux.Handle("PATCH /internal/v1/products/{id}/category", guard([]string{superAdmin, categoryMerch}, "catalog:merchandising", catalog))

	// Customer Support / Resolution, Fraud, Finance & Logistics Orders
	mux.Handle("GET /internal/v1/orders", guard([]string{superAdmin, csAgent, fraudRisk, financeOps, logisticsOps}, "orders:read", order))
	mux.Handle("PATCH /internal/v1/orders/{id}/status", guard([]string{superAdmin, csAgent}, "orders:intervene", order))

	// Finance & Settlement Ops + Fraud + CS
	mux.Handle("GET /internal/v1/payments", guard([]string{superAdmin, financeOps, csAgent, fraudRisk}, "payments:read", payment))

	// Logistics & Courier Ops + CS
	mux.Handle("GET /internal/v1/shipments", guard([]string{superAdmin, logisticsOps, csAgent}, "logistics:read", shipping))
	mux.Handle("GET /internal/v1/shipping/rates", guard([]string{superAdmin, logisticsOps, csAgent}, "logistics:read", shipping))

	return logger(mux)
}

func mustProxy(raw string) *httputil.ReverseProxy {
	target, err := url.Parse(raw)
	if err != nil {
		log.Fatalf("invalid upstream url %q: %v", raw, err)
	}
	return httputil.NewSingleHostReverseProxy(target)
}

func logger(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("[internal-admin-gateway] %s %s (%s)", r.Method, r.URL.Path, time.Since(start))
	})
}
