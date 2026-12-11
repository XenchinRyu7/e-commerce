package domain

import (
	"context"
	"errors"
	"time"
)

// StaffRole is the RBAC role of an internal employee.
// These roles live strictly in internal-iam-service and never exist in the public auth-service.
type StaffRole string

const (
	RoleSuperAdmin    StaffRole = "SUPER_ADMIN"
	RoleCSAgent       StaffRole = "CS_AGENT"
	RoleTrustSafety   StaffRole = "TRUST_SAFETY"
	RoleFraudRisk     StaffRole = "FRAUD_RISK"
	RoleFinanceOps    StaffRole = "FINANCE_OPS"
	RoleCategoryMerch StaffRole = "CATEGORY_MERCH"
	RoleLogisticsOps  StaffRole = "LOGISTICS_OPS"
)

// Internal dashboard identifiers so each split Back-Office FE can enforce role-to-portal access.
const (
	DashboardSuperAdmin    = "super-admin"
	DashboardCSResolution  = "cs-resolution"
	DashboardTrustSafety   = "trust-safety"
	DashboardFraudRisk     = "fraud-risk"
	DashboardFinanceOps    = "finance-ops"
	DashboardMerchandising = "merchandising"
	DashboardLogisticsOps  = "logistics-ops"
)

// Granular internal permission scopes.
const (
	PermSystemHealthRead    = "system:health:read"
	PermStaffManage         = "staff:manage"
	PermRBACRead            = "rbac:read"
	PermAuditRead           = "audit:read"
	PermUsersRead           = "users:read"
	PermUsersFreeze         = "users:freeze"
	PermShopsRead           = "shops:read"
	PermShopsModerate       = "shops:moderate"
	PermCatalogRead         = "catalog:read"
	PermCatalogModerate     = "catalog:moderate"
	PermCatalogMerchandise  = "catalog:merchandising"
	PermOrdersRead          = "orders:read"
	PermOrdersIntervene     = "orders:intervene"
	PermPaymentsRead        = "payments:read"
	PermPaymentsSettlement  = "payments:settlement"
	PermLogisticsRead       = "logistics:read"
	PermLogisticsManage     = "logistics:manage"
)

type RolePolicy struct {
	Role              StaffRole `json:"role"`
	Label             string    `json:"label"`
	Description       string    `json:"description"`
	AllowedDashboards []string  `json:"allowed_dashboards"`
	Permissions       []string  `json:"permissions"`
}

var rolePolicies = map[StaffRole]RolePolicy{
	RoleSuperAdmin: {
		Role:        RoleSuperAdmin,
		Label:       "Super Admin / System Admin",
		Description: "Mengatur hak akses (RBAC) seluruh karyawan internal dan memantau audit log sistem.",
		AllowedDashboards: []string{
			DashboardSuperAdmin,
			DashboardCSResolution,
			DashboardTrustSafety,
			DashboardFraudRisk,
			DashboardFinanceOps,
			DashboardMerchandising,
			DashboardLogisticsOps,
		},
		Permissions: []string{
			PermSystemHealthRead,
			PermStaffManage,
			PermRBACRead,
			PermAuditRead,
			PermUsersRead,
			PermUsersFreeze,
			PermShopsRead,
			PermShopsModerate,
			PermCatalogRead,
			PermCatalogModerate,
			PermCatalogMerchandise,
			PermOrdersRead,
			PermOrdersIntervene,
			PermPaymentsRead,
			PermPaymentsSettlement,
			PermLogisticsRead,
			PermLogisticsManage,
		},
	},
	RoleCSAgent: {
		Role:              RoleCSAgent,
		Label:             "Customer Support / Resolution Agent",
		Description:       "Menangani sengketa/komplain pembeli vs penjual dan memutuskan refund atau penerusan dana.",
		AllowedDashboards: []string{DashboardCSResolution},
		Permissions: []string{
			PermSystemHealthRead,
			PermUsersRead,
			PermCatalogRead,
			PermOrdersRead,
			PermOrdersIntervene,
			PermPaymentsRead,
			PermLogisticsRead,
		},
	},
	RoleTrustSafety: {
		Role:              RoleTrustSafety,
		Label:             "Trust & Safety / Content Moderator",
		Description:       "Memantau dan memblokir produk terlarang, toko fiktif, atau ulasan spam.",
		AllowedDashboards: []string{DashboardTrustSafety},
		Permissions: []string{
			PermSystemHealthRead,
			PermUsersRead,
			PermShopsRead,
			PermShopsModerate,
			PermCatalogRead,
			PermCatalogModerate,
		},
	},
	RoleFraudRisk: {
		Role:              RoleFraudRisk,
		Label:             "Fraud & Risk Analyst",
		Description:       "Memantau transaksi mencurigakan dan membekukan akun/saldo/toko terindikasi curang.",
		AllowedDashboards: []string{DashboardFraudRisk},
		Permissions: []string{
			PermSystemHealthRead,
			PermUsersRead,
			PermUsersFreeze,
			PermShopsRead,
			PermShopsModerate,
			PermOrdersRead,
			PermPaymentsRead,
		},
	},
	RoleFinanceOps: {
		Role:              RoleFinanceOps,
		Label:             "Finance & Settlement Ops",
		Description:       "Memantau rekonsiliasi mutasi bank vs escrow, pencairan dana (disbursement), pajak & komisi.",
		AllowedDashboards: []string{DashboardFinanceOps},
		Permissions: []string{
			PermSystemHealthRead,
			PermOrdersRead,
			PermPaymentsRead,
			PermPaymentsSettlement,
		},
	},
	RoleCategoryMerch: {
		Role:              RoleCategoryMerch,
		Label:             "Category / Campaign & Merchandising Manager",
		Description:       "Mengatur kurasi homepage banner, jadwal Flash Sale, kampanye promo, dan kategori produk.",
		AllowedDashboards: []string{DashboardMerchandising},
		Permissions: []string{
			PermSystemHealthRead,
			PermShopsRead,
			PermCatalogRead,
			PermCatalogMerchandise,
		},
	},
	RoleLogisticsOps: {
		Role:              RoleLogisticsOps,
		Label:             "Logistics & Courier Ops",
		Description:       "Memantau performa SLA kurir, menangani paket hilang/nyangkut, dan mengatur tarif wilayah.",
		AllowedDashboards: []string{DashboardLogisticsOps},
		Permissions: []string{
			PermSystemHealthRead,
			PermOrdersRead,
			PermLogisticsRead,
			PermLogisticsManage,
		},
	},
}

var orderedRoles = []StaffRole{
	RoleSuperAdmin,
	RoleCSAgent,
	RoleTrustSafety,
	RoleFraudRisk,
	RoleFinanceOps,
	RoleCategoryMerch,
	RoleLogisticsOps,
}

func IsValidStaffRole(role StaffRole) bool {
	_, ok := rolePolicies[role]
	return ok
}

func PolicyForRole(role StaffRole) (RolePolicy, bool) {
	p, ok := rolePolicies[role]
	if !ok {
		return RolePolicy{}, false
	}
	perms := make([]string, len(p.Permissions))
	copy(perms, p.Permissions)
	dashboards := make([]string, len(p.AllowedDashboards))
	copy(dashboards, p.AllowedDashboards)
	p.Permissions = perms
	p.AllowedDashboards = dashboards
	return p, true
}

func AllRolePolicies() []RolePolicy {
	out := make([]RolePolicy, 0, len(orderedRoles))
	for _, r := range orderedRoles {
		p, _ := PolicyForRole(r)
		out = append(out, p)
	}
	return out
}

var (
	ErrStaffNotFound      = errors.New("staff not found")
	ErrInvalidCredentials = errors.New("invalid email or password")
	ErrStaffInactive      = errors.New("staff account is deactivated")
	ErrEmailExists        = errors.New("staff email already exists")
	ErrInvalidStaffRole   = errors.New("invalid staff role")
)

type Staff struct {
	ID                string    `json:"id"`
	Name              string    `json:"name"`
	Email             string    `json:"email"`
	Role              StaffRole `json:"role"`
	Active            bool      `json:"active"`
	Permissions       []string  `json:"permissions"`
	AllowedDashboards []string  `json:"allowed_dashboards"`
	PasswordHash      string    `json:"-"`
	Salt              string    `json:"-"`
	CreatedAt         time.Time `json:"created_at"`
}

type StaffRepository interface {
	FindByEmail(ctx context.Context, email string) (*Staff, error)
	FindByID(ctx context.Context, id string) (*Staff, error)
	List(ctx context.Context) ([]*Staff, error)
	Create(ctx context.Context, staff *Staff) error
	SetActive(ctx context.Context, id string, active bool) (*Staff, error)
	SetRole(ctx context.Context, id string, role StaffRole) (*Staff, error)
}
