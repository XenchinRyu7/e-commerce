package usecase

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"strings"
	"time"

	"github.com/saefulrdevs/e-commerce/pkg/auth"
	"github.com/saefulrdevs/e-commerce/services/auth-service/internal/domain"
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
	email := strings.ToLower(strings.TrimSpace(input.Email))
	role := input.Role
	if role == "" {
		role = domain.RoleBuyer
	}
	if role != domain.RoleBuyer && role != domain.RoleSeller {
		return nil, domain.ErrInvalidRole
	}

	user := &domain.User{
		ID:           generateID("usr"),
		Name:         strings.TrimSpace(input.Name),
		Email:        email,
		PasswordHash: hashPassword(input.Password),
		Role:         role,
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

// Note: In production, swap this with bcrypt/argon2id once approved in internal registry.
func hashPassword(raw string) string {
	sum := sha256.Sum256([]byte("ecom-salt:" + raw))
	return hex.EncodeToString(sum[:])
}

func generateID(prefix string) string {
	b := make([]byte, 6)
	_, _ = rand.Read(b)
	return prefix + "_" + hex.EncodeToString(b)
}
