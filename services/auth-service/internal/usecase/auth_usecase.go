package usecase

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"strings"
	"time"
	"unicode"

	"auth-service/internal/domain"
	"auth-service/internal/shared/auth"
)

type AuthUsecase struct {
	repo      domain.UserRepository
	jwtSecret string
	tokenTTL  time.Duration
}

func NewAuthUsecase(repo domain.UserRepository, jwtSecret string, tokenTTL time.Duration) *AuthUsecase {
	return &AuthUsecase{
		repo:      repo,
		jwtSecret: jwtSecret,
		tokenTTL:  tokenTTL,
	}
}

type RegisterInput struct {
	Name     string
	Email    string
	Password string
	Role     domain.Role
}

type AuthResult struct {
	User        *domain.User `json:"user"`
	AccessToken string       `json:"access_token"`
}

func (uc *AuthUsecase) Register(ctx context.Context, input RegisterInput) (*AuthResult, error) {
	if !isStrongPassword(input.Password) {
		return nil, domain.ErrWeakPassword
	}

	email := strings.ToLower(strings.TrimSpace(input.Email))
	// Tokopedia-style onboarding: every new user starts as CUSTOMER and can upgrade to MITRA by opening a shop.
	user := &domain.User{
		ID:           generateID("usr"),
		Name:         strings.TrimSpace(input.Name),
		Email:        email,
		PasswordHash: hashPassword(input.Password),
		Role:         domain.RoleCustomer,
		CreatedAt:    time.Now().UTC(),
	}

	if err := uc.repo.Create(ctx, user); err != nil {
		return nil, err
	}

	token, err := uc.issueToken(user)
	if err != nil {
		return nil, err
	}
	return &AuthResult{User: user, AccessToken: token}, nil
}

func (uc *AuthUsecase) Login(ctx context.Context, email, password string) (*AuthResult, error) {
	user, err := uc.repo.FindByEmail(ctx, strings.ToLower(strings.TrimSpace(email)))
	if err != nil {
		return nil, domain.ErrInvalidCredentials
	}
	if user.PasswordHash != hashPassword(password) {
		return nil, domain.ErrInvalidCredentials
	}

	token, err := uc.issueToken(user)
	if err != nil {
		return nil, err
	}
	return &AuthResult{User: user, AccessToken: token}, nil
}

func (uc *AuthUsecase) UpgradeToMitra(ctx context.Context, userID, shopName, shopCity string) (*AuthResult, error) {
	user, err := uc.repo.UpgradeToMitra(ctx, userID, strings.TrimSpace(shopName), strings.TrimSpace(shopCity))
	if err != nil {
		return nil, err
	}
	token, err := uc.issueToken(user)
	if err != nil {
		return nil, err
	}
	return &AuthResult{User: user, AccessToken: token}, nil
}

func (uc *AuthUsecase) GetProfile(ctx context.Context, userID string) (*domain.User, error) {
	return uc.repo.FindByID(ctx, userID)
}

func (uc *AuthUsecase) issueToken(user *domain.User) (string, error) {
	return auth.SignToken(auth.Claims{
		UserID: user.ID,
		Email:  user.Email,
		Role:   string(user.Role),
		Exp:    time.Now().Add(uc.tokenTTL).Unix(),
	}, uc.jwtSecret)
}

func isStrongPassword(p string) bool {
	if len(p) < 8 {
		return false
	}
	var hasUpper, hasLower, hasDigit, hasSpecial bool
	for _, r := range p {
		switch {
		case unicode.IsUpper(r):
			hasUpper = true
		case unicode.IsLower(r):
			hasLower = true
		case unicode.IsDigit(r):
			hasDigit = true
		case unicode.IsPunct(r) || unicode.IsSymbol(r):
			hasSpecial = true
		}
	}
	return hasUpper && hasLower && hasDigit && hasSpecial
}

func hashPassword(raw string) string {
	sum := sha256.Sum256([]byte("ecom-salt:" + raw))
	return hex.EncodeToString(sum[:])
}

func generateID(prefix string) string {
	b := make([]byte, 6)
	_, _ = rand.Read(b)
	return prefix + "_" + hex.EncodeToString(b)
}
