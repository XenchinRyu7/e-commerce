package repository

import (
	"bytes"
	"context"
	"fmt"
	"net/http"
	"sync"
	"time"

	"payment-service/internal/domain"
)

type MemoryPaymentRepository struct {
	mu    sync.RWMutex
	items map[string]*domain.Payment
}

func NewMemoryPaymentRepository() *MemoryPaymentRepository {
	return &MemoryPaymentRepository{items: make(map[string]*domain.Payment)}
}

func (r *MemoryPaymentRepository) Create(_ context.Context, p *domain.Payment) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	cp := *p
	r.items[p.ID] = &cp
	return nil
}

func (r *MemoryPaymentRepository) FindByID(_ context.Context, id string) (*domain.Payment, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	p, ok := r.items[id]
	if !ok {
		return nil, domain.ErrPaymentNotFound
	}
	cp := *p
	return &cp, nil
}

func (r *MemoryPaymentRepository) ListByBuyer(_ context.Context, buyerID string) ([]*domain.Payment, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	out := make([]*domain.Payment, 0)
	for _, p := range r.items {
		if buyerID == "" || p.BuyerID == buyerID {
			cp := *p
			out = append(out, &cp)
		}
	}
	return out, nil
}

func (r *MemoryPaymentRepository) MarkPaid(_ context.Context, id string) (*domain.Payment, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	p, ok := r.items[id]
	if !ok {
		return nil, domain.ErrPaymentNotFound
	}
	now := time.Now().UTC()
	p.Status = domain.PaymentPaid
	p.EscrowStatus = "HELD_IN_ESCROW"
	p.PaidAt = &now
	cp := *p
	return &cp, nil
}

// HTTPOrderNotifier calls order-service to transition order status when payment succeeds.
type HTTPOrderNotifier struct {
	baseURL string
	client  *http.Client
}

func NewHTTPOrderNotifier(baseURL string) *HTTPOrderNotifier {
	return &HTTPOrderNotifier{
		baseURL: baseURL,
		client:  &http.Client{Timeout: 5 * time.Second},
	}
}

func (n *HTTPOrderNotifier) MarkOrderProcessing(ctx context.Context, orderID string) error {
	url := fmt.Sprintf("%s/api/v1/orders/%s/status", n.baseURL, orderID)
	req, err := http.NewRequestWithContext(ctx, http.MethodPatch, url, bytes.NewBufferString(`{"status":"PROCESSING"}`))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := n.client.Do(req)
	if err != nil {
		return fmt.Errorf("%w: %v", domain.ErrOrderCallbackFail, err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("%w: status %d", domain.ErrOrderCallbackFail, resp.StatusCode)
	}
	return nil
}
