package repository

import (
	"context"
	"sort"
	"sync"
	"time"

	"product-catalog-service/internal/domain"
)

type MemoryProductRepository struct {
	mu    sync.RWMutex
	items map[string]*domain.Product
}

func NewMemoryProductRepository() *MemoryProductRepository {
	repo := &MemoryProductRepository{
		items: make(map[string]*domain.Product),
	}
	repo.seed()
	return repo
}

func (r *MemoryProductRepository) seed() {
	now := time.Now().UTC()
	seeds := []*domain.Product{
		{
			ID:          "prd_001",
			MerchantID:  "shp_01",
			Name:        "Mechanical Keyboard 75% Aluminum",
			Category:    "Electronics",
			Description: "Hot-swappable aluminum mechanical keyboard with tactile switches.",
			PriceIDR:    1250000,
			Stock:       25,
			Status:      domain.StatusActive,
			CreatedAt:   now,
			UpdatedAt:   now,
		},
		{
			ID:          "prd_002",
			MerchantID:  "shp_01",
			Name:        "USB-C GaN Charger 100W",
			Category:    "Accessories",
			Description: "Compact 3-port GaN fast charger for laptops and phones.",
			PriceIDR:    450000,
			Stock:       50,
			Status:      domain.StatusActive,
			CreatedAt:   now,
			UpdatedAt:   now,
		},
		{
			ID:          "prd_003",
			MerchantID:  "shp_01",
			Name:        "Ergonomic Desk Mat Matte Black",
			Category:    "Workspace",
			Description: "Water-resistant vegan leather desk mat 90x40cm.",
			PriceIDR:    185000,
			Stock:       100,
			Status:      domain.StatusActive,
			CreatedAt:   now,
			UpdatedAt:   now,
		},
		{
			ID:          "prd_004",
			MerchantID:  "shp_01",
			Name:        "Monitor Light Bar Asymmetric LED",
			Category:    "Workspace",
			Description: "Lampu layar anti-glare dengan pengaturan suhu warna 2700K-6500K.",
			PriceIDR:    389000,
			Stock:       18,
			Status:      domain.StatusActive,
			CreatedAt:   now,
			UpdatedAt:   now,
		},
		{
			ID:          "prd_005",
			MerchantID:  "shp_01",
			Name:        "Laptop Stand Aluminum CNC Foldable",
			Category:    "Workspace",
			Description: "Penyangga laptop berbahan aluminum alloy ergonomis untuk 13-16 inci.",
			PriceIDR:    275000,
			Stock:       4,
			Status:      domain.StatusActive,
			CreatedAt:   now,
			UpdatedAt:   now,
		},
		{
			ID:          "prd_006",
			MerchantID:  "shp_01",
			Name:        "Kabel USB-C Braided 240W PD 2 Meter",
			Category:    "Accessories",
			Description: "Kabel nylon braided E-Marker mendukung pengisian cepat 240W.",
			PriceIDR:    95000,
			Stock:       64,
			Status:      domain.StatusActive,
			CreatedAt:   now,
			UpdatedAt:   now,
		},
	}
	for _, p := range seeds {
		r.items[p.ID] = p
	}
}

func (r *MemoryProductRepository) ListActive(_ context.Context) ([]*domain.Product, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	out := make([]*domain.Product, 0, len(r.items))
	for _, p := range r.items {
		if p.Status == domain.StatusActive {
			cp := *p
			out = append(out, &cp)
		}
	}
	return out, nil
}

func (r *MemoryProductRepository) ListAll(_ context.Context) ([]*domain.Product, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	out := make([]*domain.Product, 0, len(r.items))
	for _, p := range r.items {
		cp := *p
		out = append(out, &cp)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ID < out[j].ID })
	return out, nil
}

func (r *MemoryProductRepository) ListByMerchant(_ context.Context, merchantID string) ([]*domain.Product, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	out := make([]*domain.Product, 0)
	for _, p := range r.items {
		if p.MerchantID == merchantID {
			cp := *p
			out = append(out, &cp)
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ID < out[j].ID })
	return out, nil
}

func (r *MemoryProductRepository) Update(_ context.Context, id, merchantID string, priceIDR int64, stock int, name, category, desc string) (*domain.Product, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	p, ok := r.items[id]
	if !ok {
		return nil, domain.ErrProductNotFound
	}
	if p.MerchantID != merchantID {
		return nil, domain.ErrNotProductOwner
	}
	if name != "" {
		p.Name = name
	}
	if category != "" {
		p.Category = category
	}
	if desc != "" {
		p.Description = desc
	}
	if priceIDR > 0 {
		p.PriceIDR = priceIDR
	}
	if stock >= 0 {
		p.Stock = stock
	}
	p.UpdatedAt = time.Now().UTC()
	cp := *p
	return &cp, nil
}

func (r *MemoryProductRepository) Delete(_ context.Context, id, merchantID string) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	p, ok := r.items[id]
	if !ok {
		return domain.ErrProductNotFound
	}
	if p.MerchantID != merchantID {
		return domain.ErrNotProductOwner
	}
	delete(r.items, id)
	return nil
}

func (r *MemoryProductRepository) FindByID(_ context.Context, id string) (*domain.Product, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	p, ok := r.items[id]
	if !ok {
		return nil, domain.ErrProductNotFound
	}
	cp := *p
	return &cp, nil
}

func (r *MemoryProductRepository) Create(_ context.Context, p *domain.Product) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	cp := *p
	r.items[p.ID] = &cp
	return nil
}

func (r *MemoryProductRepository) ReserveStock(_ context.Context, id string, qty int) (*domain.Product, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	p, ok := r.items[id]
	if !ok {
		return nil, domain.ErrProductNotFound
	}
	if p.Status != domain.StatusActive {
		return nil, domain.ErrProductBlocked
	}
	if p.Stock < qty {
		return nil, domain.ErrInsufficientStock
	}
	p.Stock -= qty
	p.UpdatedAt = time.Now().UTC()
	cp := *p
	return &cp, nil
}

func (r *MemoryProductRepository) UpdateStatus(_ context.Context, id string, status domain.ProductStatus) (*domain.Product, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	p, ok := r.items[id]
	if !ok {
		return nil, domain.ErrProductNotFound
	}
	p.Status = status
	p.UpdatedAt = time.Now().UTC()
	cp := *p
	return &cp, nil
}

func (r *MemoryProductRepository) UpdateCategory(_ context.Context, id, category string) (*domain.Product, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	p, ok := r.items[id]
	if !ok {
		return nil, domain.ErrProductNotFound
	}
	p.Category = category
	p.UpdatedAt = time.Now().UTC()
	cp := *p
	return &cp, nil
}
