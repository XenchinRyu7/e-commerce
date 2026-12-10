package repository

import (
	"context"
	"sync"
	"time"

	"cart-service/internal/domain"
)

// MemoryCartRepository simulates a fast Redis-backed cart store.
type MemoryCartRepository struct {
	mu    sync.RWMutex
	carts map[string]map[string]domain.CartItem
}

func NewMemoryCartRepository() *MemoryCartRepository {
	return &MemoryCartRepository{
		carts: make(map[string]map[string]domain.CartItem),
	}
}

func (r *MemoryCartRepository) buildCart(buyerID string) *domain.Cart {
	itemsMap := r.carts[buyerID]
	items := make([]domain.CartItem, 0, len(itemsMap))
	var totalIDR int64
	var totalQty int
	for _, it := range itemsMap {
		items = append(items, it)
		totalIDR += it.PriceIDR * int64(it.Quantity)
		totalQty += it.Quantity
	}
	return &domain.Cart{
		BuyerID:    buyerID,
		Items:      items,
		TotalIDR:   totalIDR,
		TotalItems: totalQty,
		UpdatedAt:  time.Now().UTC(),
	}
}

func (r *MemoryCartRepository) Get(_ context.Context, buyerID string) (*domain.Cart, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	return r.buildCart(buyerID), nil
}

func (r *MemoryCartRepository) AddItem(_ context.Context, buyerID string, item domain.CartItem) (*domain.Cart, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	if r.carts[buyerID] == nil {
		r.carts[buyerID] = make(map[string]domain.CartItem)
	}
	existing, ok := r.carts[buyerID][item.ProductID]
	if ok {
		existing.Quantity += item.Quantity
		r.carts[buyerID][item.ProductID] = existing
	} else {
		r.carts[buyerID][item.ProductID] = item
	}
	return r.buildCart(buyerID), nil
}

func (r *MemoryCartRepository) RemoveItem(_ context.Context, buyerID, productID string) (*domain.Cart, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	if r.carts[buyerID] != nil {
		delete(r.carts[buyerID], productID)
	}
	return r.buildCart(buyerID), nil
}

func (r *MemoryCartRepository) Clear(_ context.Context, buyerID string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	delete(r.carts, buyerID)
	return nil
}
