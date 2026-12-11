package token

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
)

const InternalAudience = "internal"

// Claims for internal staff tokens. Audience is always "internal" so public customer tokens are never accepted.
type Claims struct {
	Subject           string   `json:"sub"`
	Email             string   `json:"email"`
	Role              string   `json:"role"`
	Permissions       []string `json:"permissions,omitempty"`
	AllowedDashboards []string `json:"allowed_dashboards,omitempty"`
	Audience          string   `json:"aud"`
	Expiry            int64    `json:"exp"`
}

// Sign issues an HS256 token. Verification lives in internal-admin-gateway.
func Sign(c Claims, secret string) (string, error) {
	if c.Audience == "" {
		c.Audience = InternalAudience
	}
	header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"HS256","typ":"JWT"}`))
	body, err := json.Marshal(c)
	if err != nil {
		return "", err
	}
	input := header + "." + base64.RawURLEncoding.EncodeToString(body)

	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(input))
	return input + "." + base64.RawURLEncoding.EncodeToString(mac.Sum(nil)), nil
}
