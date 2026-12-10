package repository

import (
	"context"
	"sync"

	"internal-iam-service/internal/domain"
)

// MemoryAuditRepository is append-only. Production should use an immutable store (e.g. WORM bucket or ledger table).
type MemoryAuditRepository struct {
	mu      sync.RWMutex
	entries []*domain.AuditEntry
}

func NewMemoryAuditRepository() *MemoryAuditRepository {
	return &MemoryAuditRepository{}
}

func (r *MemoryAuditRepository) Append(_ context.Context, e *domain.AuditEntry) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	cp := *e
	r.entries = append(r.entries, &cp)
	return nil
}

// List returns the newest entries first.
func (r *MemoryAuditRepository) List(_ context.Context, limit int) ([]*domain.AuditEntry, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	out := make([]*domain.AuditEntry, 0, limit)
	for i := len(r.entries) - 1; i >= 0 && len(out) < limit; i-- {
		cp := *r.entries[i]
		out = append(out, &cp)
	}
	return out, nil
}
