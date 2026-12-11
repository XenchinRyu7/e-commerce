package repository

import (
	"context"
	"sort"
	"sync"
	"time"

	"auth-service/internal/domain"
	"auth-service/internal/usecase"
)

type MemoryUserRepository struct {
	mu      sync.RWMutex
	byID    map[string]*domain.User
	byEmail map[string]*domain.User
	shops   map[string]*domain.Shop
	members map[string]*domain.ShopMember
}

func NewMemoryUserRepository() *MemoryUserRepository {
	repo := &MemoryUserRepository{
		byID:    make(map[string]*domain.User),
		byEmail: make(map[string]*domain.User),
		shops:   make(map[string]*domain.Shop),
		members: make(map[string]*domain.ShopMember),
	}
	repo.seed()
	return repo
}

func (r *MemoryUserRepository) seed() {
	// Strong default password meeting policy: NusaMart@2026!
	const seedPass = "NusaMart@2026!"
	now := time.Now().UTC()

	users := []struct {
		id, name, email, salt string
		role                  domain.Role
	}{
		{"usr_buyer_01", "Budi Santoso", "buyer@nusamart.id", "b1u8", domain.RoleBuyer},
		{"usr_seller_owner_01", "Rama Pratama (Owner)", "seller@nusamart.id", "s2o9", domain.RoleSeller},
		{"usr_seller_catalog_01", "Dina Kartika (Admin Katalog)", "catalog.seller@nusamart.id", "s3c4", domain.RoleSeller},
		{"usr_seller_warehouse_01", "Fajar Nugroho (Admin Gudang)", "warehouse.seller@nusamart.id", "s4w5", domain.RoleSeller},
		{"usr_seller_chat_01", "Siti Rahma (Admin Chat)", "chat.seller@nusamart.id", "s5h6", domain.RoleSeller},
	}

	for _, u := range users {
		usr := &domain.User{
			ID:           u.id,
			Name:         u.name,
			Email:        u.email,
			Salt:         u.salt,
			PasswordHash: usecase.HashPassword(u.salt, seedPass),
			Role:         u.role,
			Status:       domain.AccountStatusActive,
			CreatedAt:    now,
		}
		r.byID[usr.ID] = usr
		r.byEmail[usr.Email] = usr
	}

	// Official Store demo shop with full sub-role team.
	shop := &domain.Shop{
		ID:          "shp_01",
		Name:        "Nusantara Tech Official",
		City:        "Jakarta Selatan",
		Tier:        domain.ShopTierOfficialStore,
		OwnerUserID: "usr_seller_owner_01",
		Active:      true,
		CreatedAt:   now,
	}
	r.shops[shop.ID] = shop

	members := []*domain.ShopMember{
		{ID: "mbr_01", ShopID: shop.ID, UserID: "usr_seller_owner_01", Role: domain.ShopRoleOwner, Active: true, CreatedAt: now},
		{ID: "mbr_02", ShopID: shop.ID, UserID: "usr_seller_catalog_01", Role: domain.ShopRoleCatalogAdmin, Active: true, CreatedAt: now},
		{ID: "mbr_03", ShopID: shop.ID, UserID: "usr_seller_warehouse_01", Role: domain.ShopRoleWarehouseAdmin, Active: true, CreatedAt: now},
		{ID: "mbr_04", ShopID: shop.ID, UserID: "usr_seller_chat_01", Role: domain.ShopRoleChatAdmin, Active: true, CreatedAt: now},
	}
	for _, m := range members {
		r.members[m.ID] = m
	}
}

func (r *MemoryUserRepository) Create(_ context.Context, user *domain.User) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	if _, exists := r.byEmail[user.Email]; exists {
		return domain.ErrEmailAlreadyExists
	}
	cp := *user
	r.byID[cp.ID] = &cp
	r.byEmail[cp.Email] = &cp
	return nil
}

func (r *MemoryUserRepository) FindByEmail(_ context.Context, email string) (*domain.User, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	user, ok := r.byEmail[email]
	if !ok {
		return nil, domain.ErrUserNotFound
	}
	cp := *user
	return &cp, nil
}

func (r *MemoryUserRepository) FindByID(_ context.Context, id string) (*domain.User, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	user, ok := r.byID[id]
	if !ok {
		return nil, domain.ErrUserNotFound
	}
	cp := *user
	return &cp, nil
}

func (r *MemoryUserRepository) ListUsers(_ context.Context) ([]*domain.User, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	out := make([]*domain.User, 0, len(r.byID))
	for _, u := range r.byID {
		cp := *u
		out = append(out, &cp)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ID < out[j].ID })
	return out, nil
}

func (r *MemoryUserRepository) SetUserStatus(_ context.Context, id string, status domain.AccountStatus) (*domain.User, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	u, ok := r.byID[id]
	if !ok {
		return nil, domain.ErrUserNotFound
	}
	u.Status = status
	cp := *u
	return &cp, nil
}

func (r *MemoryUserRepository) CreateShopWithOwner(_ context.Context, shop *domain.Shop, ownerMember *domain.ShopMember) (*domain.Shop, *domain.ShopMember, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	u, ok := r.byID[ownerMember.UserID]
	if !ok {
		return nil, nil, domain.ErrUserNotFound
	}

	scp := *shop
	r.shops[scp.ID] = &scp

	mcp := *ownerMember
	r.members[mcp.ID] = &mcp

	u.Role = domain.RoleSeller

	hydrated := r.decorateMemberLocked(&mcp)
	return &scp, &hydrated, nil
}

func (r *MemoryUserRepository) FindShopByID(_ context.Context, shopID string) (*domain.Shop, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	s, ok := r.shops[shopID]
	if !ok {
		return nil, domain.ErrShopNotFound
	}
	cp := *s
	return &cp, nil
}

func (r *MemoryUserRepository) ListShops(_ context.Context) ([]*domain.Shop, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	out := make([]*domain.Shop, 0, len(r.shops))
	for _, s := range r.shops {
		cp := *s
		out = append(out, &cp)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ID < out[j].ID })
	return out, nil
}

func (r *MemoryUserRepository) SetShopActive(_ context.Context, shopID string, active bool) (*domain.Shop, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	s, ok := r.shops[shopID]
	if !ok {
		return nil, domain.ErrShopNotFound
	}
	s.Active = active
	cp := *s
	return &cp, nil
}

func (r *MemoryUserRepository) ListMembersByUser(_ context.Context, userID string) ([]domain.ShopMember, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	out := make([]domain.ShopMember, 0)
	for _, m := range r.members {
		if m.UserID == userID {
			out = append(out, r.decorateMemberLocked(m))
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ID < out[j].ID })
	return out, nil
}

func (r *MemoryUserRepository) ListMembersByShop(_ context.Context, shopID string) ([]domain.ShopMember, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	if _, ok := r.shops[shopID]; !ok {
		return nil, domain.ErrShopNotFound
	}
	out := make([]domain.ShopMember, 0)
	for _, m := range r.members {
		if m.ShopID == shopID {
			out = append(out, r.decorateMemberLocked(m))
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ID < out[j].ID })
	return out, nil
}

func (r *MemoryUserRepository) FindShopMember(_ context.Context, shopID, userID string) (*domain.ShopMember, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	for _, m := range r.members {
		if m.ShopID == shopID && m.UserID == userID {
			hydrated := r.decorateMemberLocked(m)
			return &hydrated, nil
		}
	}
	return nil, domain.ErrNotShopMember
}

func (r *MemoryUserRepository) AddShopMember(_ context.Context, member *domain.ShopMember) (*domain.ShopMember, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	if _, ok := r.shops[member.ShopID]; !ok {
		return nil, domain.ErrShopNotFound
	}
	u, ok := r.byID[member.UserID]
	if !ok {
		return nil, domain.ErrUserNotFound
	}
	for _, existing := range r.members {
		if existing.ShopID == member.ShopID && existing.UserID == member.UserID {
			return nil, domain.ErrMemberExists
		}
	}

	cp := *member
	r.members[cp.ID] = &cp
	u.Role = domain.RoleSeller

	hydrated := r.decorateMemberLocked(&cp)
	return &hydrated, nil
}

func (r *MemoryUserRepository) UpdateShopMember(_ context.Context, shopID, memberID string, role domain.ShopRole, active *bool) (*domain.ShopMember, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	m, ok := r.members[memberID]
	if !ok || m.ShopID != shopID {
		return nil, domain.ErrMemberNotFound
	}

	nextRole := m.Role
	if role != "" {
		nextRole = role
	}
	nextActive := m.Active
	if active != nil {
		nextActive = *active
	}

	// Guard against removing or demoting the last active shop owner.
	if m.Role == domain.ShopRoleOwner && m.Active && (nextRole != domain.ShopRoleOwner || !nextActive) {
		if r.countActiveOwnersLocked(shopID) <= 1 {
			return nil, domain.ErrLastShopOwner
		}
	}

	m.Role = nextRole
	m.Active = nextActive
	r.syncUserBaseRoleLocked(m.UserID)

	hydrated := r.decorateMemberLocked(m)
	return &hydrated, nil
}

func (r *MemoryUserRepository) RemoveShopMember(_ context.Context, shopID, memberID string) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	m, ok := r.members[memberID]
	if !ok || m.ShopID != shopID {
		return domain.ErrMemberNotFound
	}
	if m.Role == domain.ShopRoleOwner && m.Active && r.countActiveOwnersLocked(shopID) <= 1 {
		return domain.ErrLastShopOwner
	}

	userID := m.UserID
	delete(r.members, memberID)
	r.syncUserBaseRoleLocked(userID)
	return nil
}

func (r *MemoryUserRepository) countActiveOwnersLocked(shopID string) int {
	count := 0
	for _, m := range r.members {
		if m.ShopID == shopID && m.Role == domain.ShopRoleOwner && m.Active {
			count++
		}
	}
	return count
}

func (r *MemoryUserRepository) syncUserBaseRoleLocked(userID string) {
	u, ok := r.byID[userID]
	if !ok {
		return
	}
	for _, m := range r.members {
		if m.UserID == userID && m.Active {
			if s, ok := r.shops[m.ShopID]; ok && s.Active {
				u.Role = domain.RoleSeller
				return
			}
		}
	}
	u.Role = domain.RoleBuyer
}

func (r *MemoryUserRepository) decorateMemberLocked(m *domain.ShopMember) domain.ShopMember {
	out := *m
	out.Permissions = domain.ShopPermissionsForRole(m.Role)
	if s, ok := r.shops[m.ShopID]; ok {
		out.ShopName = s.Name
		out.ShopCity = s.City
		out.ShopTier = s.Tier
		out.ShopActive = s.Active
	}
	if u, ok := r.byID[m.UserID]; ok {
		out.UserName = u.Name
		out.UserEmail = u.Email
	}
	return out
}
