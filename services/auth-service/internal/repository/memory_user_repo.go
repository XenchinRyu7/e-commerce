package repository

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"sync"
	"time"

	"auth-service/internal/domain"
)

type MemoryUserRepository struct {
	mu      sync.RWMutex
	byID    map[string]*domain.User
	byEmail map[string]*domain.User
}

func NewMemoryUserRepository() *MemoryUserRepository {
	repo := &MemoryUserRepository{
		byID:    make(map[string]*domain.User),
		byEmail: make(map[string]*domain.User),
	}
	repo.seed()
	return repo
}

func (r *MemoryUserRepository) seed() {
	// Strong default password meeting policy: NusaMart@2026!
	sum := sha256.Sum256([]byte("ecom-salt:NusaMart@2026!"))
	defaultPass := hex.EncodeToString(sum[:])
	now := time.Now().UTC()

	seeds := []*domain.User{
		{ID: "usr_customer_01", Name: "Budi Santoso", Email: "customer@nusamart.id", PasswordHash: defaultPass, Role: domain.RoleCustomer, CreatedAt: now},
		{ID: "usr_mitra_01", Name: "Mitra Nusantara", Email: "mitra@nusamart.id", PasswordHash: defaultPass, Role: domain.RoleMitra, ShopName: "Nusantara Tech Official", ShopCity: "Jakarta Selatan", CreatedAt: now},
		{ID: "usr_admin_01", Name: "Admin NusaMart", Email: "admin@nusamart.id", PasswordHash: defaultPass, Role: domain.RoleAdmin, CreatedAt: now},
	}
	for _, u := range seeds {
		r.byID[u.ID] = u
		r.byEmail[u.Email] = u
	}
}

func (r *MemoryUserRepository) Create(_ context.Context, user *domain.User) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	if _, exists := r.byEmail[user.Email]; exists {
		return domain.ErrEmailAlreadyExists
	}
	r.byID[user.ID] = user
	r.byEmail[user.Email] = user
	return nil
}

func (r *MemoryUserRepository) FindByEmail(_ context.Context, email string) (*domain.User, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	user, ok := r.byEmail[email]
	if !ok {
		return nil, domain.ErrUserNotFound
	}
	return user, nil
}

func (r *MemoryUserRepository) FindByID(_ context.Context, id string) (*domain.User, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	user, ok := r.byID[id]
	if !ok {
		return nil, domain.ErrUserNotFound
	}
	return user, nil
}

func (r *MemoryUserRepository) UpgradeToMitra(_ context.Context, id, shopName, shopCity string) (*domain.User, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	user, ok := r.byID[id]
	if !ok {
		return nil, domain.ErrUserNotFound
	}
	if user.Role == domain.RoleMitra {
		return nil, domain.ErrAlreadyMitra
	}
	user.Role = domain.RoleMitra
	user.ShopName = shopName
	user.ShopCity = shopCity
	cp := *user
	return &cp, nil
}
