package domain

import (
	"context"
	"time"
)

type ShippingRate struct {
	Code    string `json:"code"`
	Courier string `json:"courier"`
	Service string `json:"service"`
	ETADays string `json:"eta_days"`
	CostIDR int64  `json:"cost_idr"`
}

type Shipment struct {
	ID         string    `json:"id"`
	OrderID    string    `json:"order_id"`
	Courier    string    `json:"courier"`
	AWBNumber  string    `json:"awb_number"`
	CostIDR    int64     `json:"cost_idr"`
	Status     string    `json:"status"` // PICKUP_REQUESTED, IN_TRANSIT, DELIVERED
	CreatedAt  time.Time `json:"created_at"`
}

type ShippingRepository interface {
	Create(ctx context.Context, s *Shipment) error
	List(ctx context.Context) ([]*Shipment, error)
}

type OrderShipNotifier interface {
	MarkOrderShipped(ctx context.Context, orderID string) error
}
