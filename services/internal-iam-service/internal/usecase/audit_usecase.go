package usecase

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"time"

	"internal-iam-service/internal/domain"
)

type AuditUsecase struct {
	repo domain.AuditRepository
}

func NewAuditUsecase(repo domain.AuditRepository) *AuditUsecase {
	return &AuditUsecase{repo: repo}
}

func (uc *AuditUsecase) Record(ctx context.Context, e domain.AuditEntry) (*domain.AuditEntry, error) {
	b := make([]byte, 6)
	_, _ = rand.Read(b)
	e.ID = "aud_" + hex.EncodeToString(b)
	e.CreatedAt = time.Now().UTC()
	if err := uc.repo.Append(ctx, &e); err != nil {
		return nil, err
	}
	return &e, nil
}

func (uc *AuditUsecase) List(ctx context.Context, limit int) ([]*domain.AuditEntry, error) {
	if limit <= 0 || limit > 500 {
		limit = 100
	}
	return uc.repo.List(ctx, limit)
}
