package usecase

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"strings"
	"time"

	"shipping-service/internal/domain"
)

type ShippingUsecase struct {
	repo     domain.ShippingRepository
	notifier domain.OrderShipNotifier
}

func NewShippingUsecase(repo domain.ShippingRepository, notifier domain.OrderShipNotifier) *ShippingUsecase {
	return &ShippingUsecase{repo: repo, notifier: notifier}
}

func (uc *ShippingUsecase) ListRates() []domain.ShippingRate {
	return []domain.ShippingRate{
		{Code: "JNE_REG", Courier: "JNE", Service: "Reguler", ETADays: "2-3 hari", CostIDR: 18000},
		{Code: "SICEPAT_BEST", Courier: "SiCepat", Service: "BEST Next Day", ETADays: "1 hari", CostIDR: 26000},
		{Code: "GOSEND_INSTANT", Courier: "GoSend", Service: "Instant 3 Jam", ETADays: "Hari ini", CostIDR: 38000},
	}
}

func (uc *ShippingUsecase) RequestPickup(ctx context.Context, orderID, courierCode string) (*domain.Shipment, error) {
	if courierCode == "" {
		courierCode = "JNE_REG"
	}
	var cost int64 = 18000
	courier := "JNE"
	for _, r := range uc.ListRates() {
		if r.Code == courierCode {
			cost = r.CostIDR
			courier = r.Courier
			break
		}
	}

	b := make([]byte, 4)
	_, _ = rand.Read(b)
	awb := fmt.Sprintf("%s-%s", strings.ToUpper(courier), strings.ToUpper(hex.EncodeToString(b)))

	s := &domain.Shipment{
		ID:        "shp_" + hex.EncodeToString(b),
		OrderID:   orderID,
		Courier:   courier,
		AWBNumber: awb,
		CostIDR:   cost,
		Status:    "IN_TRANSIT",
		CreatedAt: time.Now().UTC(),
	}
	if err := uc.repo.Create(ctx, s); err != nil {
		return nil, err
	}
	_ = uc.notifier.MarkOrderShipped(ctx, orderID)
	return s, nil
}

func (uc *ShippingUsecase) ListShipments(ctx context.Context) ([]*domain.Shipment, error) {
	return uc.repo.List(ctx)
}
