package repository

import (
	"context"
	"sort"
	"sync"
	"time"

	"internal-iam-service/internal/domain"
	"internal-iam-service/internal/usecase"
)

type MemoryStaffRepository struct {
	mu      sync.RWMutex
	byID    map[string]*domain.Staff
	byEmail map[string]*domain.Staff
}

// Seed password for every staff account: NusaOps#2026 (meets the same strength policy as external users).
const seedPassword = "NusaOps#2026"

func NewMemoryStaffRepository() *MemoryStaffRepository {
	r := &MemoryStaffRepository{
		byID:    make(map[string]*domain.Staff),
		byEmail: make(map[string]*domain.Staff),
	}
	now := time.Now().UTC()
	seeds := []struct {
		id, name, email, salt string
		role                  domain.StaffRole
	}{
		{"stf_001", "Super Admin", "superadmin@ops.nusamart.id", "s1a7", domain.RoleSuperAdmin},
		{"stf_002", "Customer Support / Resolution", "cs@ops.nusamart.id", "c4e8", domain.RoleCSAgent},
		{"stf_003", "Trust & Safety Moderator", "trust@ops.nusamart.id", "t9c2", domain.RoleTrustSafety},
		{"stf_004", "Fraud & Risk Analyst", "fraud@ops.nusamart.id", "r6d1", domain.RoleFraudRisk},
		{"stf_005", "Finance & Settlement Ops", "finance@ops.nusamart.id", "f3b5", domain.RoleFinanceOps},
		{"stf_006", "Category & Merchandising", "merch@ops.nusamart.id", "m8k3", domain.RoleCategoryMerch},
		{"stf_007", "Logistics & Courier Ops", "logistics@ops.nusamart.id", "l2p9", domain.RoleLogisticsOps},
	}
	for _, s := range seeds {
		st := &domain.Staff{
			ID:           s.id,
			Name:         s.name,
			Email:        s.email,
			Role:         s.role,
			Active:       true,
			Salt:         s.salt,
			PasswordHash: usecase.HashPassword(s.salt, seedPassword),
			CreatedAt:    now,
		}
		r.byID[st.ID] = st
		r.byEmail[st.Email] = st
	}
	return r
}

func (r *MemoryStaffRepository) FindByEmail(_ context.Context, email string) (*domain.Staff, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	s, ok := r.byEmail[email]
	if !ok {
		return nil, domain.ErrStaffNotFound
	}
	cp := *s
	return &cp, nil
}

func (r *MemoryStaffRepository) FindByID(_ context.Context, id string) (*domain.Staff, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	s, ok := r.byID[id]
	if !ok {
		return nil, domain.ErrStaffNotFound
	}
	cp := *s
	return &cp, nil
}

func (r *MemoryStaffRepository) List(_ context.Context) ([]*domain.Staff, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	out := make([]*domain.Staff, 0, len(r.byID))
	for _, s := range r.byID {
		cp := *s
		out = append(out, &cp)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ID < out[j].ID })
	return out, nil
}

func (r *MemoryStaffRepository) Create(_ context.Context, s *domain.Staff) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	if _, exists := r.byEmail[s.Email]; exists {
		return domain.ErrEmailExists
	}
	cp := *s
	r.byID[s.ID] = &cp
	r.byEmail[s.Email] = &cp
	return nil
}

func (r *MemoryStaffRepository) SetActive(_ context.Context, id string, active bool) (*domain.Staff, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	s, ok := r.byID[id]
	if !ok {
		return nil, domain.ErrStaffNotFound
	}
	s.Active = active
	cp := *s
	return &cp, nil
}

func (r *MemoryStaffRepository) SetRole(_ context.Context, id string, role domain.StaffRole) (*domain.Staff, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	s, ok := r.byID[id]
	if !ok {
		return nil, domain.ErrStaffNotFound
	}
	s.Role = role
	cp := *s
	return &cp, nil
}
