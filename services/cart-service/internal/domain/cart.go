package domain

import (
	"context"
	"time"
)

type CartItem struct {
	ProductID   string `json:"product_id"`
	ProductName string `json:"product_name"`
	PriceIDR    int64  `json:"price_idr"`
	Quantity    int    `json:"quantity"`
}

type Cart struct {
	BuyerID    string     `json:"buyer_id"`
	Items      []CartItem `json:"items"`
	TotalIDR   int64      `json:"total_idr"`
	TotalItems int        `json:"total_items"`
	UpdatedAt  time.Time  `json:"updated_at"`
}

type CartRepository interface {
	Get(ctx context.Context, buyerID string) (*Cart, error)
	AddItem(ctx context.Context, buyerID string, item CartItem) (*Cart, error)
	RemoveItem(ctx context.Context, buyerID, productID string) (*Cart, error)
	Clear(ctx context.Context, buyerID string) error
}
