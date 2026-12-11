package usecase_test

import (
	"context"
	"errors"
	"testing"
	"time"

	"internal-iam-service/internal/domain"
	"internal-iam-service/internal/repository"
	"internal-iam-service/internal/usecase"
)

func TestInternalIAMSevenRolesAndRBAC(t *testing.T) {
	ctx := context.Background()
	repo := repository.NewMemoryStaffRepository()
	uc := usecase.NewAuthUsecase(repo, "test-internal-secret", time.Hour)

	expected := []struct {
		email     string
		role      domain.StaffRole
		dashboard string
	}{
		{"superadmin@ops.nusamart.id", domain.RoleSuperAdmin, domain.DashboardSuperAdmin},
		{"cs@ops.nusamart.id", domain.RoleCSAgent, domain.DashboardCSResolution},
		{"trust@ops.nusamart.id", domain.RoleTrustSafety, domain.DashboardTrustSafety},
		{"fraud@ops.nusamart.id", domain.RoleFraudRisk, domain.DashboardFraudRisk},
		{"finance@ops.nusamart.id", domain.RoleFinanceOps, domain.DashboardFinanceOps},
		{"merch@ops.nusamart.id", domain.RoleCategoryMerch, domain.DashboardMerchandising},
		{"logistics@ops.nusamart.id", domain.RoleLogisticsOps, domain.DashboardLogisticsOps},
	}

	for _, tc := range expected {
		res, err := uc.Login(ctx, tc.email, "NusaOps#2026")
		if err != nil {
			t.Fatalf("login failed for %s: %v", tc.email, err)
		}
		if res.Staff.Role != tc.role {
			t.Fatalf("expected role %s for %s, got %s", tc.role, tc.email, res.Staff.Role)
		}
		if len(res.Staff.Permissions) == 0 {
			t.Fatalf("expected permissions populated for %s", tc.role)
		}
		foundDash := false
		for _, d := range res.Staff.AllowedDashboards {
			if d == tc.dashboard {
				foundDash = true
				break
			}
		}
		if !foundDash {
			t.Fatalf("expected dashboard %s in %v", tc.dashboard, res.Staff.AllowedDashboards)
		}
	}

	if got := len(uc.RBACMatrix()); got != 7 {
		t.Fatalf("expected 7 policies in RBAC matrix, got %d", got)
	}

	// Creating staff with invalid role fails.
	if _, err := uc.CreateStaff(ctx, "Bad", "bad@ops.nusamart.id", "NusaOps#2026", "BUYER"); !errors.Is(err, domain.ErrInvalidStaffRole) {
		t.Fatalf("expected ErrInvalidStaffRole, got %v", err)
	}

	// Updating role succeeds and refreshes permissions/dashboards.
	updated, err := uc.SetStaffRole(ctx, "stf_007", domain.RoleFraudRisk)
	if err != nil {
		t.Fatalf("set staff role failed: %v", err)
	}
	if updated.Role != domain.RoleFraudRisk || updated.AllowedDashboards[0] != domain.DashboardFraudRisk {
		t.Fatalf("unexpected updated staff policy: %+v", updated)
	}
}
