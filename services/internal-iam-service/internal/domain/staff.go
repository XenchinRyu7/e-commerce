package domain

import (
	"context"
	"errors"
	"time"
)

// StaffRole is the RBAC role of an internal employee. These roles never exist in the public auth-service.
type StaffRole string

const (
	RoleSuperAdmin  StaffRole = "SUPER_ADMIN"
	RoleTrustSafety StaffRole = "TRUST_SAFETY"
	RoleCSAgent     StaffRole = "CS_AGENT"
	RoleFinanceOps  StaffRole = "FINANCE_OPS"
)

var (
	ErrStaffNotFound      = errors.New("staff not found")
	ErrInvalidCredentials = errors.New("invalid email or password")
	ErrStaffInactive      = errors.New("staff account is deactivated")
	ErrEmailExists        = errors.New("staff email already exists")
	ErrInvalidStaffRole   = errors.New("invalid staff role")
)

type Staff struct {
	ID           string    `json:"id"`
	Name         string    `json:"name"`
	Email        string    `json:"email"`
	Role         StaffRole `json:"role"`
	Active       bool      `json:"active"`
	PasswordHash string    `json:"-"`
	Salt         string    `json:"-"`
	CreatedAt    time.Time `json:"created_at"`
}

type StaffRepository interface {
	FindByEmail(ctx context.Context, email string) (*Staff, error)
	FindByID(ctx context.Context, id string) (*Staff, error)
	List(ctx context.Context) ([]*Staff, error)
	Create(ctx context.Context, staff *Staff) error
	SetActive(ctx context.Context, id string, active bool) (*Staff, error)
}
