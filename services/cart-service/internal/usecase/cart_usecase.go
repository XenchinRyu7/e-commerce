package usecase

import (
	"context"

	"cart-service/internal/domain"
)

type CartUsecase struct {
	repo domain.CartRepository
}

func NewCartUsecase(repo domain.CartRepository) *CartUsecase {
	return &CartUsecase{repo: repo}
}

func (uc *CartUsecase) GetCart(ctx context.Context, buyerID string) (*domain.Cart, error) {
	return uc.repo.Get(ctx, buyerID)
}

func (uc *CartUsecase) AddItem(ctx context.Context, buyerID string, item domain.CartItem) (*domain.Cart, error) {
	if item.Quantity <= 0 {
		item.Quantity = 1
	}
	return uc.repo.AddItem(ctx, buyerID, item)
}

func (uc *CartUsecase) RemoveItem(ctx context.Context, buyerID, productID string) (*domain.Cart, error) {
	return uc.repo.RemoveItem(ctx, buyerID, productID)
}

func (uc *CartUsecase) Clear(ctx context.Context, buyerID string) error {
	return uc.repo.Clear(ctx, buyerID)
}
