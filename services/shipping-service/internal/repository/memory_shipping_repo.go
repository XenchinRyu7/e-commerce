package repository

import (
	"bytes"
	"context"
	"fmt"
	"net/http"
	"sync"
	"time"

	"shipping-service/internal/domain"
)

type MemoryShippingRepository struct {
	mu    sync.RWMutex
	items map[string]*domain.Shipment
}

func NewMemoryShippingRepository() *MemoryShippingRepository {
	return &MemoryShippingRepository{items: make(map[string]*domain.Shipment)}
}

func (r *MemoryShippingRepository) Create(_ context.Context, s *domain.Shipment) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	cp := *s
	r.items[s.ID] = &cp
	return nil
}

func (r *MemoryShippingRepository) List(_ context.Context) ([]*domain.Shipment, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	out := make([]*domain.Shipment, 0, len(r.items))
	for _, s := range r.items {
		cp := *s
		out = append(out, &cp)
	}
	return out, nil
}

type HTTPOrderShipNotifier struct {
	baseURL string
	client  *http.Client
}

func NewHTTPOrderShipNotifier(baseURL string) *HTTPOrderShipNotifier {
	return &HTTPOrderShipNotifier{
		baseURL: baseURL,
		client:  &http.Client{Timeout: 5 * time.Second},
	}
}

func (n *HTTPOrderShipNotifier) MarkOrderShipped(ctx context.Context, orderID string) error {
	url := fmt.Sprintf("%s/api/v1/orders/%s/status", n.baseURL, orderID)
	req, err := http.NewRequestWithContext(ctx, http.MethodPatch, url, bytes.NewBufferString(`{"status":"SHIPPED"}`))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := n.client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	return nil
}
