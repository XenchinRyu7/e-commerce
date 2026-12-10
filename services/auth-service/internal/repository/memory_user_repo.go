package repository

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"sync"
	"time"

	"github.com/saefulrdevs/e-commerce/services/auth-service/internal/domain"
)

// MemoryUserRepository implements domain.UserRepository in-memory for zero-dependency startup.
// Swap with a PostgresUserRepository implementing the exact same interface when DB driver is enabled.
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
	sum := sha256.Sum256([]byte("ecom-salt:password123"))
	defaultPass := hex.EncodeToString(sum[:])
	now := time.Now().UTC()

	seeds := []*domain.User{
		{ID: "usr_buyer_01", Name: "Budi Buyer", Email: "buyer@demo.local", PasswordHash: defaultPass, Role: domain.RoleBuyer, CreatedAt: now},
		{ID: "usr_seller_01", Name: "Toko Ethereal", Email: "seller@demo.local", PasswordHash: defaultPass, Role: domain.RoleSeller, CreatedAt: now},
		{ID: "usr_admin_01", Name: "Admin Moderator", Email: "admin@demo.local", PasswordHash: defaultPass, Role: domain.RoleSuperAdmin, CreatedAt: now},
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
