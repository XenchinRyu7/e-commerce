package domain

import (
	"context"
	"errors"
	"time"
)

type PaymentStatus string

const (
	PaymentPending PaymentStatus = "PENDING"
	PaymentPaid    PaymentStatus = "PAID"
	PaymentExpired PaymentStatus = "EXPIRED"
)

var (
	ErrPaymentNotFound    = errors.New("payment not found")
	ErrAlreadyPaid        = errors.New("payment already settled")
	ErrOrderCallbackFail  = errors.New("failed to notify order-service")
)

type Payment struct {
	ID            string        `json:"id"`
	OrderID       string        `json:"order_id"`
	BuyerID       string        `json:"buyer_id"`
	Method        string        `json:"method"` // VA_BCA, VA_MANDIRI, QRIS
	VirtualNumber string        `json:"virtual_number"`
	AmountIDR     int64         `json:"amount_idr"`
	Status        PaymentStatus `json:"status"`
	EscrowStatus  string        `json:"escrow_status"` // NONE, HELD_IN_ESCROW, RELEASED
	CreatedAt     time.Time     `json:"created_at"`
	PaidAt        *time.Time    `json:"paid_at,omitempty"`
}

type PaymentRepository interface {
	Create(ctx context.Context, p *Payment) error
	FindByID(ctx context.Context, id string) (*Payment, error)
	ListByBuyer(ctx context.Context, buyerID string) ([]*Payment, error)
	MarkPaid(ctx context.Context, id string) (*Payment, error)
}

type OrderNotifier interface {
	MarkOrderProcessing(ctx context.Context, orderID string) error
}
