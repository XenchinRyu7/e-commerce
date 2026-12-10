package proxy

import (
	"log"
	"net/http"
	"net/http/httputil"
	"net/url"
	"time"

	"internal-admin-gateway/internal/audit"
	"internal-admin-gateway/internal/middleware"
)

type Upstreams struct {
	IAM     string
	Catalog string
	Order   string
	Payment string
}

const (
	superAdmin  = "SUPER_ADMIN"
	trustSafety = "TRUST_SAFETY"
	csAgent     = "CS_AGENT"
	financeOps  = "FINANCE_OPS"
)

var anyStaff = []string{superAdmin, trustSafety, csAgent, financeOps}

func NewRouter(secret string, up Upstreams) http.Handler {
	iam := mustProxy(up.IAM)
	catalog := mustProxy(up.Catalog)
	order := mustProxy(up.Order)
	payment := mustProxy(up.Payment)
	rec := audit.NewRecorder(up.IAM)

	guard := func(roles []string, h http.Handler) http.Handler {
		return middleware.StaffAuth(secret, roles, rec.Wrap(h))
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"success":true,"data":{"service":"internal-admin-gateway","status":"ok"}}`))
	})

	// Staff identity (login is the only unauthenticated route on this gateway)
	mux.Handle("POST /internal/v1/auth/login", iam)
	mux.Handle("GET /internal/v1/auth/me", guard(anyStaff, iam))
	mux.Handle("GET /internal/v1/staff", guard([]string{superAdmin}, iam))
	mux.Handle("GET /internal/v1/audit-logs", guard([]string{superAdmin}, iam))

	// Trust & Safety
	mux.Handle("GET /internal/v1/products", guard(anyStaff, catalog))
	mux.Handle("PATCH /internal/v1/products/{id}/moderate", guard([]string{superAdmin, trustSafety}, catalog))

	// Operations & Finance
	mux.Handle("GET /internal/v1/orders", guard(anyStaff, order))
	mux.Handle("GET /internal/v1/payments", guard([]string{superAdmin, financeOps, csAgent}, payment))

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
