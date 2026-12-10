package usecase

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"strings"
	"time"

	"product-catalog-service/internal/domain"
)

type ProductUsecase struct {
	repo domain.ProductRepository
}

func NewProductUsecase(repo domain.ProductRepository) *ProductUsecase {
	return &ProductUsecase{repo: repo}
}

type CreateProductInput struct {
	MerchantID  string
	Name        string
	Category    string
	Description string
	PriceIDR    int64
	Stock       int
}

func (uc *ProductUsecase) ListActive(ctx context.Context) ([]*domain.Product, error) {
	return uc.repo.ListActive(ctx)
}

func (uc *ProductUsecase) ListAll(ctx context.Context) ([]*domain.Product, error) {
	return uc.repo.ListAll(ctx)
}

func (uc *ProductUsecase) GetByID(ctx context.Context, id string) (*domain.Product, error) {
	return uc.repo.FindByID(ctx, id)
}

func (uc *ProductUsecase) Create(ctx context.Context, in CreateProductInput) (*domain.Product, error) {
	now := time.Now().UTC()
	p := &domain.Product{
		ID:          generateID("prd"),
		MerchantID:  in.MerchantID,
		Name:        strings.TrimSpace(in.Name),
		Category:    strings.TrimSpace(in.Category),
		Description: strings.TrimSpace(in.Description),
		PriceIDR:    in.PriceIDR,
		Stock:       in.Stock,
		Status:      domain.StatusActive,
		CreatedAt:   now,
		UpdatedAt:   now,
	}
	if err := uc.repo.Create(ctx, p); err != nil {
		return nil, err
	}
	return p, nil
}

func (uc *ProductUsecase) ReserveStock(ctx context.Context, productID string, qty int) (*domain.Product, error) {
	return uc.repo.ReserveStock(ctx, productID, qty)
}

func (uc *ProductUsecase) Moderate(ctx context.Context, productID string, status domain.ProductStatus) (*domain.Product, error) {
	return uc.repo.UpdateStatus(ctx, productID, status)
}

func generateID(prefix string) string {
	b := make([]byte, 6)
	_, _ = rand.Read(b)
	return prefix + "_" + hex.EncodeToString(b)
}
