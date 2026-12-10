package domain

import (
	"context"
	"errors"
	"time"
)

type Role string

// Public-zone roles only. Internal staff roles live in internal-iam-service and never touch this service.
const (
	RoleCustomer Role = "CUSTOMER"
	RoleMitra    Role = "MITRA"
)

var (
	ErrUserNotFound       = errors.New("user not found")
	ErrEmailAlreadyExists = errors.New("email already registered")
	ErrInvalidCredentials = errors.New("invalid email or password")
	ErrInvalidRole        = errors.New("invalid role")
	ErrWeakPassword       = errors.New("password must be at least 8 chars with uppercase, lowercase, number, and special character")
	ErrAlreadyMitra       = errors.New("account is already a Mitra")
)

type User struct {
	ID           string    `json:"id"`
	Name         string    `json:"name"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"`
	Role         Role      `json:"role"`
	ShopName     string    `json:"shop_name,omitempty"`
	ShopCity     string    `json:"shop_city,omitempty"`
	CreatedAt    time.Time `json:"created_at"`
}

// UserRepository is the outbound port defined in domain (Clean Architecture).
type UserRepository interface {
	Create(ctx context.Context, user *User) error
	FindByEmail(ctx context.Context, email string) (*User, error)
	FindByID(ctx context.Context, id string) (*User, error)
	UpgradeToMitra(ctx context.Context, id, shopName, shopCity string) (*User, error)
}
