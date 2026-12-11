package domain

import (
	"context"
	"errors"
	"time"
)

// Role represents the base external-zone account role.
// Internal employee roles live strictly in internal-iam-service and never touch auth-service.
type Role string

const (
	RoleBuyer  Role = "BUYER"
	RoleSeller Role = "SELLER"
)

// AccountStatus controls whether an external user can authenticate and transact.
type AccountStatus string

const (
	AccountStatusActive AccountStatus = "ACTIVE"
	AccountStatusFrozen AccountStatus = "FROZEN"
)

// ShopTier distinguishes regular merchants from Official Stores.
type ShopTier string

const (
	ShopTierRegular       ShopTier = "REGULAR"
	ShopTierOfficialStore ShopTier = "OFFICIAL_STORE"
)

// ShopRole represents per-shop sub-roles for Seller / Merchant teams (Official Store & large shops).
type ShopRole string

const (
	ShopRoleOwner          ShopRole = "SELLER_OWNER"
	ShopRoleCatalogAdmin   ShopRole = "SELLER_CATALOG_ADMIN"
	ShopRoleWarehouseAdmin ShopRole = "SELLER_WAREHOUSE_ADMIN"
	ShopRoleChatAdmin      ShopRole = "SELLER_CHAT_ADMIN"
)

// External-zone granular permission constants.
const (
	PermBuyerBrowse     = "buyer:browse"
	PermBuyerCart       = "buyer:cart"
	PermBuyerOrder      = "buyer:order"
	PermBuyerPay        = "buyer:pay"
	PermBuyerTrack      = "buyer:track"
	PermBuyerReview     = "buyer:review"
	PermBuyerComplain   = "buyer:complain"
	PermShopManage      = "shop:manage"
	PermShopMembers     = "shop:members:manage"
	PermShopCatalogRead = "shop:catalog:read"
	PermShopCatalogEdit = "shop:catalog:write"
	PermShopOrdersRead  = "shop:orders:read"
	PermShopOrdersEdit  = "shop:orders:write"
	PermShopShipWrite   = "shop:shipping:write"
	PermShopChatRead    = "shop:chat:read"
	PermShopChatWrite   = "shop:chat:write"
	PermShopWithdraw    = "shop:finance:withdraw"
)

var buyerBasePermissions = []string{
	PermBuyerBrowse,
	PermBuyerCart,
	PermBuyerOrder,
	PermBuyerPay,
	PermBuyerTrack,
	PermBuyerReview,
	PermBuyerComplain,
}

var shopRolePermissions = map[ShopRole][]string{
	ShopRoleOwner: {
		PermShopManage,
		PermShopMembers,
		PermShopCatalogRead,
		PermShopCatalogEdit,
		PermShopOrdersRead,
		PermShopOrdersEdit,
		PermShopShipWrite,
		PermShopChatRead,
		PermShopChatWrite,
		PermShopWithdraw,
	},
	ShopRoleCatalogAdmin: {
		PermShopCatalogRead,
		PermShopCatalogEdit,
	},
	ShopRoleWarehouseAdmin: {
		PermShopCatalogRead,
		PermShopOrdersRead,
		PermShopOrdersEdit,
		PermShopShipWrite,
	},
	ShopRoleChatAdmin: {
		PermShopCatalogRead,
		PermShopOrdersRead,
		PermShopChatRead,
		PermShopChatWrite,
	},
}

// IsValidShopRole validates a Seller sub-role.
func IsValidShopRole(r ShopRole) bool {
	_, ok := shopRolePermissions[r]
	return ok
}

// ShopPermissionsForRole returns a copy of permissions granted to a Seller sub-role.
func ShopPermissionsForRole(r ShopRole) []string {
	perms := shopRolePermissions[r]
	out := make([]string, len(perms))
	copy(out, perms)
	return out
}

// EffectivePermissions returns base buyer permissions plus active shop sub-role permissions.
func EffectivePermissions(shopRole ShopRole) []string {
	out := make([]string, 0, len(buyerBasePermissions)+len(shopRolePermissions[shopRole]))
	out = append(out, buyerBasePermissions...)
	if perms, ok := shopRolePermissions[shopRole]; ok {
		out = append(out, perms...)
	}
	return out
}

var (
	ErrUserNotFound       = errors.New("user not found")
	ErrEmailAlreadyExists = errors.New("email already registered")
	ErrInvalidCredentials = errors.New("invalid email or password")
	ErrInvalidRole        = errors.New("invalid role")
	ErrInvalidShopRole    = errors.New("invalid seller sub-role")
	ErrWeakPassword       = errors.New("password must be at least 8 chars with uppercase, lowercase, number, and special character")
	ErrAccountFrozen      = errors.New("account is frozen by risk & compliance")
	ErrShopNotFound       = errors.New("shop not found")
	ErrShopInactive       = errors.New("shop is suspended")
	ErrNotShopMember      = errors.New("user is not an active member of this shop")
	ErrShopForbidden      = errors.New("insufficient shop sub-role permission")
	ErrMemberExists       = errors.New("user is already a member of this shop")
	ErrMemberNotFound     = errors.New("shop member not found")
	ErrLastShopOwner      = errors.New("cannot remove or demote the last active shop owner")
)

type Shop struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	City        string    `json:"city"`
	Tier        ShopTier  `json:"tier"`
	OwnerUserID string    `json:"owner_user_id"`
	Active      bool      `json:"active"`
	CreatedAt   time.Time `json:"created_at"`
}

type ShopMember struct {
	ID          string    `json:"id"`
	ShopID      string    `json:"shop_id"`
	ShopName    string    `json:"shop_name,omitempty"`
	ShopCity    string    `json:"shop_city,omitempty"`
	ShopTier    ShopTier  `json:"shop_tier,omitempty"`
	ShopActive  bool      `json:"shop_active"`
	UserID      string    `json:"user_id"`
	UserName    string    `json:"user_name,omitempty"`
	UserEmail   string    `json:"user_email,omitempty"`
	Role        ShopRole  `json:"role"`
	Permissions []string  `json:"permissions"`
	Active      bool      `json:"active"`
	CreatedAt   time.Time `json:"created_at"`
}

type User struct {
	ID              string        `json:"id"`
	Name            string        `json:"name"`
	Email           string        `json:"email"`
	PasswordHash    string        `json:"-"`
	Salt            string        `json:"-"`
	Role            Role          `json:"role"`
	Status          AccountStatus `json:"status"`
	ActiveShopID    string        `json:"active_shop_id,omitempty"`
	ActiveShopRole  ShopRole      `json:"active_shop_role,omitempty"`
	ShopName        string        `json:"shop_name,omitempty"`
	ShopCity        string        `json:"shop_city,omitempty"`
	Permissions     []string      `json:"permissions"`
	ShopMemberships []ShopMember  `json:"shop_memberships,omitempty"`
	CreatedAt       time.Time     `json:"created_at"`
}

// UserRepository is the outbound port defined in domain (Clean Architecture).
type UserRepository interface {
	Create(ctx context.Context, user *User) error
	FindByEmail(ctx context.Context, email string) (*User, error)
	FindByID(ctx context.Context, id string) (*User, error)
	ListUsers(ctx context.Context) ([]*User, error)
	SetUserStatus(ctx context.Context, id string, status AccountStatus) (*User, error)

	CreateShopWithOwner(ctx context.Context, shop *Shop, ownerMember *ShopMember) (*Shop, *ShopMember, error)
	FindShopByID(ctx context.Context, shopID string) (*Shop, error)
	ListShops(ctx context.Context) ([]*Shop, error)
	SetShopActive(ctx context.Context, shopID string, active bool) (*Shop, error)

	ListMembersByUser(ctx context.Context, userID string) ([]ShopMember, error)
	ListMembersByShop(ctx context.Context, shopID string) ([]ShopMember, error)
	FindShopMember(ctx context.Context, shopID, userID string) (*ShopMember, error)
	AddShopMember(ctx context.Context, member *ShopMember) (*ShopMember, error)
	UpdateShopMember(ctx context.Context, shopID, memberID string, role ShopRole, active *bool) (*ShopMember, error)
	RemoveShopMember(ctx context.Context, shopID, memberID string) error
}
