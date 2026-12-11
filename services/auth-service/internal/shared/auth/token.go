package auth

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"strings"
	"time"
)

const PublicAudience = "public"

var (
	ErrInvalidToken = errors.New("invalid token")
	ErrExpiredToken = errors.New("token expired")
)

// Claims represents the authenticated public-zone principal passed between public-api-gateway and services.
type Claims struct {
	UserID      string   `json:"sub"`
	Email       string   `json:"email"`
	Role        string   `json:"role"`                  // BUYER or SELLER
	ShopID      string   `json:"shop_id,omitempty"`     // active shop ID when acting in seller context
	ShopRole    string   `json:"shop_role,omitempty"`   // SELLER_OWNER, SELLER_CATALOG_ADMIN, SELLER_WAREHOUSE_ADMIN, SELLER_CHAT_ADMIN
	Permissions []string `json:"permissions,omitempty"` // effective buyer + active shop permissions
	Audience    string   `json:"aud"`                   // always "public"
	Exp         int64    `json:"exp"`
}

// SignToken creates a lightweight HS256 JWT using only the Go standard library.
func SignToken(claims Claims, secret string) (string, error) {
	if claims.Audience == "" {
		claims.Audience = PublicAudience
	}
	header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"HS256","typ":"JWT"}`))
	payloadBytes, err := json.Marshal(claims)
	if err != nil {
		return "", err
	}
	payload := base64.RawURLEncoding.EncodeToString(payloadBytes)
	signingInput := header + "." + payload

	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(signingInput))
	sig := base64.RawURLEncoding.EncodeToString(mac.Sum(nil))

	return signingInput + "." + sig, nil
}

// VerifyToken validates an HS256 public-zone JWT and returns its Claims.
func VerifyToken(tokenString, secret string) (*Claims, error) {
	parts := strings.Split(tokenString, ".")
	if len(parts) != 3 {
		return nil, ErrInvalidToken
	}

	signingInput := parts[0] + "." + parts[1]
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(signingInput))
	expectedSig := base64.RawURLEncoding.EncodeToString(mac.Sum(nil))

	if !hmac.Equal([]byte(parts[2]), []byte(expectedSig)) {
		return nil, ErrInvalidToken
	}

	payloadBytes, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return nil, ErrInvalidToken
	}

	var claims Claims
	if err := json.Unmarshal(payloadBytes, &claims); err != nil {
		return nil, ErrInvalidToken
	}

	if claims.Audience != PublicAudience {
		return nil, ErrInvalidToken
	}

	if claims.Exp > 0 && time.Now().Unix() > claims.Exp {
		return nil, ErrExpiredToken
	}

	return &claims, nil
}
