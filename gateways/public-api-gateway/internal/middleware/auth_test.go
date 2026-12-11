package middleware_test

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"public-api-gateway/internal/middleware"
)

func signTestToken(c middleware.Claims, secret string) string {
	header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"HS256","typ":"JWT"}`))
	body, _ := json.Marshal(c)
	input := header + "." + base64.RawURLEncoding.EncodeToString(body)
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(input))
	return input + "." + base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
}

func TestPublicGatewayAudienceAndSubRolePermissions(t *testing.T) {
	const secret = "pub-secret"

	var gotShopID, gotShopRole, gotAdminID string
	okHandler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotShopID = r.Header.Get("X-Shop-ID")
		gotShopRole = r.Header.Get("X-Shop-Role")
		gotAdminID = r.Header.Get("X-Admin-ID")
		w.WriteHeader(http.StatusOK)
	})

	catalogWrite := middleware.RequirePermission(secret, "shop:catalog:write", okHandler)

	// 1. Internal-audience token must be rejected even if signed with the same secret.
	internalTok := signTestToken(middleware.Claims{
		UserID:      "stf_001",
		Role:        "SUPER_ADMIN",
		Permissions: []string{"shop:catalog:write"},
		Audience:    "internal",
		Exp:         time.Now().Add(time.Hour).Unix(),
	}, secret)
	req := httptest.NewRequest(http.MethodPost, "/api/v1/seller/products", nil)
	req.Header.Set("Authorization", "Bearer "+internalTok)
	rr := httptest.NewRecorder()
	catalogWrite.ServeHTTP(rr, req)
	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 for internal audience token on public gateway, got %d", rr.Code)
	}

	// 2. Warehouse Admin lacks shop:catalog:write -> 403 Forbidden.
	warehouseTok := signTestToken(middleware.Claims{
		UserID:      "usr_seller_warehouse_01",
		Role:        "SELLER",
		ShopID:      "shp_01",
		ShopRole:    "SELLER_WAREHOUSE_ADMIN",
		Permissions: []string{"shop:catalog:read", "shop:orders:read", "shop:orders:write", "shop:shipping:write"},
		Audience:    middleware.PublicAudience,
		Exp:         time.Now().Add(time.Hour).Unix(),
	}, secret)
	req = httptest.NewRequest(http.MethodPost, "/api/v1/seller/products", nil)
	req.Header.Set("Authorization", "Bearer "+warehouseTok)
	rr = httptest.NewRecorder()
	catalogWrite.ServeHTTP(rr, req)
	if rr.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for warehouse admin writing catalog, got %d", rr.Code)
	}

	// 3. Catalog Admin has shop:catalog:write -> 200 OK and spoofed X-Admin-ID stripped.
	catalogTok := signTestToken(middleware.Claims{
		UserID:      "usr_seller_catalog_01",
		Role:        "SELLER",
		ShopID:      "shp_01",
		ShopRole:    "SELLER_CATALOG_ADMIN",
		Permissions: []string{"shop:catalog:read", "shop:catalog:write"},
		Audience:    middleware.PublicAudience,
		Exp:         time.Now().Add(time.Hour).Unix(),
	}, secret)
	req = httptest.NewRequest(http.MethodPost, "/api/v1/seller/products", nil)
	req.Header.Set("Authorization", "Bearer "+catalogTok)
	req.Header.Set("X-Admin-ID", "spoofed_admin")
	rr = httptest.NewRecorder()
	catalogWrite.ServeHTTP(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("expected 200 for catalog admin writing catalog, got %d", rr.Code)
	}
	if gotShopID != "shp_01" || gotShopRole != "SELLER_CATALOG_ADMIN" || gotAdminID != "" {
		t.Fatalf("unexpected forwarded headers: shop=%q role=%q admin=%q", gotShopID, gotShopRole, gotAdminID)
	}
}
