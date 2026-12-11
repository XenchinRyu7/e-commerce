package middleware

import (
	"crypto/rand"
	"encoding/hex"
	"log"
	"net/http"
	"strings"
	"time"
)

const (
	HeaderRequestID       = "X-Request-ID"
	HeaderUserID          = "X-User-ID"
	HeaderUserRole        = "X-User-Role"
	HeaderShopID          = "X-Shop-ID"
	HeaderShopRole        = "X-Shop-Role"
	HeaderUserPermissions = "X-User-Permissions"
	HeaderAdminID         = "X-Admin-ID"
	HeaderAdminRole       = "X-Admin-Role"
)

// HasPermission checks whether the gateway-injected comma-separated X-User-Permissions header contains perm.
func HasPermission(r *http.Request, perm string) bool {
	raw := r.Header.Get(HeaderUserPermissions)
	for _, p := range strings.Split(raw, ",") {
		if strings.TrimSpace(p) == perm {
			return true
		}
	}
	return false
}

// Chain applies middlewares in order (first argument wraps outermost).
func Chain(h http.Handler, mws ...func(http.Handler) http.Handler) http.Handler {
	for i := len(mws) - 1; i >= 0; i-- {
		h = mws[i](h)
	}
	return h
}

// RequestID ensures every request carries an X-Request-ID header for tracing across services.
func RequestID(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		reqID := r.Header.Get(HeaderRequestID)
		if reqID == "" {
			b := make([]byte, 8)
			_, _ = rand.Read(b)
			reqID = hex.EncodeToString(b)
			r.Header.Set(HeaderRequestID, reqID)
		}
		w.Header().Set(HeaderRequestID, reqID)
		next.ServeHTTP(w, r)
	})
}

// Logger logs method, path, request ID, and latency.
func Logger(serviceName string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			start := time.Now()
			next.ServeHTTP(w, r)
			log.Printf("[%s] req_id=%s method=%s path=%s duration=%s",
				serviceName,
				r.Header.Get(HeaderRequestID),
				r.Method,
				r.URL.Path,
				time.Since(start),
			)
		})
	}
}

// CORS enables browser requests from the storefront UI.
func CORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Request-ID, X-Admin-ID")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}
