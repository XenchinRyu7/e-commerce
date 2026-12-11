package usecase

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"time"

	"order-service/internal/domain"
)

type OrderUsecase struct {
	repo    domain.OrderRepository
	catalog domain.CatalogClient
}

func NewOrderUsecase(repo domain.OrderRepository, catalog domain.CatalogClient) *OrderUsecase {
	return &OrderUsecase{
		repo:    repo,
		catalog: catalog,
	}
}

type CreateOrderInput struct {
	BuyerID   string
	ProductID string
	Quantity  int
}

func (uc *OrderUsecase) CreateOrder(ctx context.Context, in CreateOrderInput) (*domain.Order, error) {
	reserved, err := uc.catalog.ReserveStock(ctx, in.ProductID, in.Quantity)
	if err != nil {
		return nil, err
	}

	now := time.Now().UTC()
	order := &domain.Order{
		ID:          generateID("ord"),
		BuyerID:     in.BuyerID,
		MerchantID:  reserved.MerchantID,
		ProductID:   reserved.ID,
		ProductName: reserved.Name,
		Quantity:    in.Quantity,
		UnitPrice:   reserved.PriceIDR,
		TotalPrice:  reserved.PriceIDR * int64(in.Quantity),
		Status:      domain.StatusPendingPayment,
		CreatedAt:   now,
		UpdatedAt:   now,
	}

	if err := uc.repo.Create(ctx, order); err != nil {
		return nil, err
	}
	return order, nil
}

func (uc *OrderUsecase) ListMyOrders(ctx context.Context, buyerID string) ([]*domain.Order, error) {
	return uc.repo.ListByBuyer(ctx, buyerID)
}

func (uc *OrderUsecase) ListMerchantOrders(ctx context.Context, merchantID string) ([]*domain.Order, error) {
	return uc.repo.ListByMerchant(ctx, merchantID)
}

func (uc *OrderUsecase) ForceStatus(ctx context.Context, orderID string, next domain.OrderStatus) (*domain.Order, error) {
	return uc.repo.UpdateStatus(ctx, orderID, next)
}

func (uc *OrderUsecase) TransitionStatus(ctx context.Context, orderID string, next domain.OrderStatus) (*domain.Order, error) {
	order, err := uc.repo.FindByID(ctx, orderID)
	if err != nil {
		return nil, err
	}
	if !order.CanTransition(next) {
		return nil, domain.ErrInvalidTransition
	}
	return uc.repo.UpdateStatus(ctx, orderID, next)
}

func (uc *OrderUsecase) TransitionMerchantStatus(ctx context.Context, orderID, merchantID string, next domain.OrderStatus) (*domain.Order, error) {
	order, err := uc.repo.FindByID(ctx, orderID)
	if err != nil {
		return nil, err
	}
	if order.MerchantID != merchantID {
		return nil, domain.ErrOrderForbidden
	}
	if !order.CanTransition(next) {
		return nil, domain.ErrInvalidTransition
	}
	return uc.repo.UpdateStatus(ctx, orderID, next)
}

func generateID(prefix string) string {
	b := make([]byte, 6)
	_, _ = rand.Read(b)
	return prefix + "_" + hex.EncodeToString(b)
}
