package usecase

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"strings"
	"time"

	"internal-iam-service/internal/domain"
	"internal-iam-service/internal/token"
)

type AuthUsecase struct {
	staff    domain.StaffRepository
	secret   string
	tokenTTL time.Duration
}

func NewAuthUsecase(staff domain.StaffRepository, secret string, ttl time.Duration) *AuthUsecase {
	return &AuthUsecase{staff: staff, secret: secret, tokenTTL: ttl}
}

type LoginResult struct {
	Staff       *domain.Staff `json:"staff"`
	AccessToken string        `json:"access_token"`
	ExpiresAt   int64         `json:"expires_at"`
}

func (uc *AuthUsecase) Login(ctx context.Context, email, password string) (*LoginResult, error) {
	s, err := uc.staff.FindByEmail(ctx, strings.ToLower(strings.TrimSpace(email)))
	if err != nil {
		return nil, domain.ErrInvalidCredentials
	}
	if subtle.ConstantTimeCompare([]byte(HashPassword(s.Salt, password)), []byte(s.PasswordHash)) != 1 {
		return nil, domain.ErrInvalidCredentials
	}
	if !s.Active {
		return nil, domain.ErrStaffInactive
	}

	s = hydratePolicy(s)
	exp := time.Now().Add(uc.tokenTTL).Unix()
	tok, err := token.Sign(token.Claims{
		Subject:           s.ID,
		Email:             s.Email,
		Role:              string(s.Role),
		Permissions:       s.Permissions,
		AllowedDashboards: s.AllowedDashboards,
		Audience:          token.InternalAudience,
		Expiry:            exp,
	}, uc.secret)
	if err != nil {
		return nil, err
	}
	return &LoginResult{Staff: s, AccessToken: tok, ExpiresAt: exp}, nil
}

func (uc *AuthUsecase) Me(ctx context.Context, staffID string) (*domain.Staff, error) {
	s, err := uc.staff.FindByID(ctx, staffID)
	if err != nil {
		return nil, err
	}
	return hydratePolicy(s), nil
}

func (uc *AuthUsecase) ListStaff(ctx context.Context) ([]*domain.Staff, error) {
	items, err := uc.staff.List(ctx)
	if err != nil {
		return nil, err
	}
	for i := range items {
		items[i] = hydratePolicy(items[i])
	}
	return items, nil
}

func (uc *AuthUsecase) CreateStaff(ctx context.Context, name, email, password string, role domain.StaffRole) (*domain.Staff, error) {
	if !domain.IsValidStaffRole(role) {
		return nil, domain.ErrInvalidStaffRole
	}
	b := make([]byte, 4)
	_, _ = rand.Read(b)
	salt := hex.EncodeToString(b)
	st := &domain.Staff{
		ID:           "stf_" + salt[:6],
		Name:         strings.TrimSpace(name),
		Email:        strings.ToLower(strings.TrimSpace(email)),
		Role:         role,
		Active:       true,
		Salt:         salt,
		PasswordHash: HashPassword(salt, password),
		CreatedAt:    time.Now().UTC(),
	}
	if err := uc.staff.Create(ctx, st); err != nil {
		return nil, err
	}
	return hydratePolicy(st), nil
}

func (uc *AuthUsecase) SetStaffActive(ctx context.Context, id string, active bool) (*domain.Staff, error) {
	st, err := uc.staff.SetActive(ctx, id, active)
	if err != nil {
		return nil, err
	}
	return hydratePolicy(st), nil
}

func (uc *AuthUsecase) SetStaffRole(ctx context.Context, id string, role domain.StaffRole) (*domain.Staff, error) {
	if !domain.IsValidStaffRole(role) {
		return nil, domain.ErrInvalidStaffRole
	}
	st, err := uc.staff.SetRole(ctx, id, role)
	if err != nil {
		return nil, err
	}
	return hydratePolicy(st), nil
}

func (uc *AuthUsecase) RBACMatrix() []domain.RolePolicy {
	return domain.AllRolePolicies()
}

func hydratePolicy(s *domain.Staff) *domain.Staff {
	cp := *s
	if policy, ok := domain.PolicyForRole(cp.Role); ok {
		cp.Permissions = policy.Permissions
		cp.AllowedDashboards = policy.AllowedDashboards
	}
	return &cp
}

// HashPassword uses a per-account salt. Swap with argon2id once an approved library is available internally.
func HashPassword(salt, raw string) string {
	sum := sha256.Sum256([]byte(salt + ":" + raw))
	return hex.EncodeToString(sum[:])
}
