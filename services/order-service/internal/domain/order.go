package domain

import (
	"context"
	"errors"
	"time"
)

type OrderStatus string

const (
	StatusPendingPayment OrderStatus = "PENDING_PAYMENT"
	StatusProcessing     OrderStatus = "PROCESSING"
	StatusShipped        OrderStatus = "SHIPPED"
	StatusDelivered      OrderStatus = "DELIVERED"
	StatusCompleted      OrderStatus = "COMPLETED"
	StatusCancelled      OrderStatus = "CANCELLED"
	StatusDisputed       OrderStatus = "DISPUTED"
)

var (
	ErrOrderNotFound     = errors.New("order not found")
	ErrInvalidTransition = errors.New("invalid order status transition")
	ErrCatalogReserve    = errors.New("failed to reserve product stock")
	ErrOrderForbidden    = errors.New("order does not belong to this shop")
)

type Order struct {
	ID          string      `json:"id"`
	BuyerID     string      `json:"buyer_id"`
	MerchantID  string      `json:"merchant_id"`
	ProductID   string      `json:"product_id"`
	ProductName string      `json:"product_name"`
	Quantity    int         `json:"quantity"`
	UnitPrice   int64       `json:"unit_price_idr"`
	TotalPrice  int64       `json:"total_price_idr"`
	Status      OrderStatus `json:"status"`
	CreatedAt   time.Time   `json:"created_at"`
	UpdatedAt   time.Time   `json:"updated_at"`
}

// CanTransition enforces the Order State Machine rules inside the domain layer.
func (o *Order) CanTransition(next OrderStatus) bool {
	allowed := map[OrderStatus][]OrderStatus{
		StatusPendingPayment: {StatusProcessing, StatusCancelled},
		StatusProcessing:     {StatusShipped, StatusCancelled},
		StatusShipped:        {StatusDelivered, StatusDisputed},
		StatusDelivered:      {StatusCompleted, StatusDisputed},
		StatusDisputed:       {StatusCompleted, StatusCancelled},
	}
	for _, s := range allowed[o.Status] {
		if s == next {
			return true
		}
	}
	return false
}

type OrderRepository interface {
	Create(ctx context.Context, order *Order) error
	FindByID(ctx context.Context, id string) (*Order, error)
	ListByBuyer(ctx context.Context, buyerID string) ([]*Order, error)
	ListByMerchant(ctx context.Context, merchantID string) ([]*Order, error)
	UpdateStatus(ctx context.Context, id string, status OrderStatus) (*Order, error)
}

// ReservedProduct is the response contract from product-catalog-service.
type ReservedProduct struct {
	ID         string
	MerchantID string
	Name       string
	PriceIDR   int64
}

// CatalogClient is the outbound port for inter-service calls to product-catalog-service.
type CatalogClient interface {
	ReserveStock(ctx context.Context, productID string, qty int) (*ReservedProduct, error)
}
