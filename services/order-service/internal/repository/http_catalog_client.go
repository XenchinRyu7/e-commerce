package repository

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"order-service/internal/domain"
)

// HTTPCatalogClient implements domain.CatalogClient over HTTP (inter-service call).
type HTTPCatalogClient struct {
	baseURL string
	client  *http.Client
}

func NewHTTPCatalogClient(baseURL string) *HTTPCatalogClient {
	return &HTTPCatalogClient{
		baseURL: baseURL,
		client:  &http.Client{Timeout: 5 * time.Second},
	}
}

func (c *HTTPCatalogClient) ReserveStock(ctx context.Context, productID string, qty int) (*domain.ReservedProduct, error) {
	body, _ := json.Marshal(map[string]int{"quantity": qty})
	url := fmt.Sprintf("%s/api/v1/products/%s/reserve", c.baseURL, productID)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("%w: %v", domain.ErrCatalogReserve, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("%w: catalog returned status %d", domain.ErrCatalogReserve, resp.StatusCode)
	}

	var envelope struct {
		Success bool `json:"success"`
		Data    struct {
			ID         string `json:"id"`
			MerchantID string `json:"merchant_id"`
			Name       string `json:"name"`
			PriceIDR   int64  `json:"price_idr"`
		} `json:"data"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&envelope); err != nil {
		return nil, err
	}

	return &domain.ReservedProduct{
		ID:         envelope.Data.ID,
		MerchantID: envelope.Data.MerchantID,
		Name:       envelope.Data.Name,
		PriceIDR:   envelope.Data.PriceIDR,
	}, nil
}
