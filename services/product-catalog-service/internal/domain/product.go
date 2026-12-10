package domain

import (
	"context"
	"errors"
	"time"
)

type ProductStatus string

const (
	StatusActive  ProductStatus = "ACTIVE"
	StatusBlocked ProductStatus = "BLOCKED"
)

var (
	ErrProductNotFound   = errors.New("product not found")
	ErrInsufficientStock = errors.New("insufficient stock")
	ErrProductBlocked    = errors.New("product is blocked by moderator")
)

type Product struct {
	ID          string        `json:"id"`
	MerchantID  string        `json:"merchant_id"`
	Name        string        `json:"name"`
	Category    string        `json:"category"`
	Description string        `json:"description"`
	PriceIDR    int64         `json:"price_idr"`
	Stock       int           `json:"stock"`
	Status      ProductStatus `json:"status"`
	CreatedAt   time.Time     `json:"created_at"`
	UpdatedAt   time.Time     `json:"updated_at"`
}

type ProductRepository interface {
	ListActive(ctx context.Context) ([]*Product, error)
	ListAll(ctx context.Context) ([]*Product, error)
	FindByID(ctx context.Context, id string) (*Product, error)
	Create(ctx context.Context, p *Product) error
	ReserveStock(ctx context.Context, id string, qty int) (*Product, error)
	UpdateStatus(ctx context.Context, id string, status ProductStatus) (*Product, error)
}
