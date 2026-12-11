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

	"internal-admin-gateway/internal/middleware"
)

func signInternalToken(c middleware.Claims, secret string) string {
	header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"HS256","typ":"JWT"}`))
	body, _ := json.Marshal(c)
	input := header + "." + base64.RawURLEncoding.EncodeToString(body)
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(input))
	return input + "." + base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
}

func TestInternalGatewayAudienceAndSevenRoleRBAC(t *testing.T) {
	const secret = "internal-secret"

	okHandler := http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
	})

	freezeHandler := middleware.StaffAuth(secret, []string{"SUPER_ADMIN", "FRAUD_RISK"}, "users:freeze", okHandler)

	// 1. Public-audience token must be rejected -> 401.
	pubTok := signInternalToken(middleware.Claims{
		Subject:     "usr_buyer_01",
		Role:        "SUPER_ADMIN",
		Permissions: []string{"users:freeze"},
		Audience:    "public",
		Expiry:      time.Now().Add(time.Hour).Unix(),
	}, secret)
	req := httptest.NewRequest(http.MethodPatch, "/internal/v1/users/usr_1/status", nil)
	req.Header.Set("Authorization", "Bearer "+pubTok)
	rr := httptest.NewRecorder()
	freezeHandler.ServeHTTP(rr, req)
	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 for public token on internal gateway, got %d", rr.Code)
	}

	// 2. LOGISTICS_OPS cannot freeze accounts -> 403.
	logisticsTok := signInternalToken(middleware.Claims{
		Subject:     "stf_007",
		Role:        "LOGISTICS_OPS",
		Permissions: []string{"logistics:read", "logistics:manage"},
		Audience:    middleware.InternalAudience,
		Expiry:      time.Now().Add(time.Hour).Unix(),
	}, secret)
	req = httptest.NewRequest(http.MethodPatch, "/internal/v1/users/usr_1/status", nil)
	req.Header.Set("Authorization", "Bearer "+logisticsTok)
	rr = httptest.NewRecorder()
	freezeHandler.ServeHTTP(rr, req)
	if rr.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for LOGISTICS_OPS on users:freeze, got %d", rr.Code)
	}

	// 3. FRAUD_RISK with users:freeze permission -> 200 OK.
	fraudTok := signInternalToken(middleware.Claims{
		Subject:     "stf_004",
		Role:        "FRAUD_RISK",
		Permissions: []string{"users:read", "users:freeze"},
		Audience:    middleware.InternalAudience,
		Expiry:      time.Now().Add(time.Hour).Unix(),
	}, secret)
	req = httptest.NewRequest(http.MethodPatch, "/internal/v1/users/usr_1/status", nil)
	req.Header.Set("Authorization", "Bearer "+fraudTok)
	rr = httptest.NewRecorder()
	freezeHandler.ServeHTTP(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("expected 200 for FRAUD_RISK on users:freeze, got %d", rr.Code)
	}
}
