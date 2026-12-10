package usecase

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"time"

	"payment-service/internal/domain"
)

type PaymentUsecase struct {
	repo     domain.PaymentRepository
	notifier domain.OrderNotifier
}

func NewPaymentUsecase(repo domain.PaymentRepository, notifier domain.OrderNotifier) *PaymentUsecase {
	return &PaymentUsecase{repo: repo, notifier: notifier}
}

type CreatePaymentInput struct {
	OrderID   string
	BuyerID   string
	Method    string
	AmountIDR int64
}

func (uc *PaymentUsecase) CreateInvoice(ctx context.Context, in CreatePaymentInput) (*domain.Payment, error) {
	method := in.Method
	if method == "" {
		method = "VA_BCA"
	}
	id := generateID("pay")
	vaPrefix := "8801"
	if method == "VA_MANDIRI" {
		vaPrefix = "8902"
	} else if method == "QRIS" {
		vaPrefix = "QRIS"
	}

	p := &domain.Payment{
		ID:            id,
		OrderID:       in.OrderID,
		BuyerID:       in.BuyerID,
		Method:        method,
		VirtualNumber: fmt.Sprintf("%s-%s", vaPrefix, id[4:]),
		AmountIDR:     in.AmountIDR,
		Status:        domain.PaymentPending,
		EscrowStatus:  "NONE",
		CreatedAt:     time.Now().UTC(),
	}
	if err := uc.repo.Create(ctx, p); err != nil {
		return nil, err
	}
	return p, nil
}

func (uc *PaymentUsecase) ListByBuyer(ctx context.Context, buyerID string) ([]*domain.Payment, error) {
	return uc.repo.ListByBuyer(ctx, buyerID)
}

func (uc *PaymentUsecase) ConfirmPayment(ctx context.Context, paymentID string) (*domain.Payment, error) {
	p, err := uc.repo.FindByID(ctx, paymentID)
	if err != nil {
		return nil, err
	}
	if p.Status == domain.PaymentPaid {
		return nil, domain.ErrAlreadyPaid
	}

	paid, err := uc.repo.MarkPaid(ctx, paymentID)
	if err != nil {
		return nil, err
	}
	if err := uc.notifier.MarkOrderProcessing(ctx, paid.OrderID); err != nil {
		return paid, err
	}
	return paid, nil
}

func generateID(prefix string) string {
	b := make([]byte, 5)
	_, _ = rand.Read(b)
	return prefix + "_" + hex.EncodeToString(b)
}
