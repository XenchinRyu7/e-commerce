package httpdelivery

import (
	"errors"
	"log"
	"net/http"

	"github.com/saefulrdevs/e-commerce/pkg/httputil"
	"github.com/saefulrdevs/e-commerce/pkg/middleware"
	"github.com/saefulrdevs/e-commerce/services/product-catalog-service/internal/domain"
	"github.com/saefulrdevs/e-commerce/services/product-catalog-service/internal/usecase"
)

type ProductHandler struct {
	uc *usecase.ProductUsecase
}

func NewProductHandler(uc *usecase.ProductUsecase) *ProductHandler {
	return &ProductHandler{uc: uc}
}

func (h *ProductHandler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /health", h.Health)
	mux.HandleFunc("GET /api/v1/products", h.List)
	mux.HandleFunc("GET /api/v1/products/{id}", h.GetByID)
	mux.HandleFunc("POST /api/v1/products", h.Create)
	mux.HandleFunc("POST /api/v1/products/{id}/reserve", h.ReserveStock)

	// Internal Back-Office route (reached via Internal Admin Gateway)
	mux.HandleFunc("PATCH /internal/v1/products/{id}/moderate", h.Moderate)
}

func (h *ProductHandler) Health(w http.ResponseWriter, _ *http.Request) {
	httputil.WriteJSON(w, http.StatusOK, map[string]string{
		"service": "product-catalog-service",
		"status":  "ok",
	})
}

func (h *ProductHandler) List(w http.ResponseWriter, r *http.Request) {
	items, err := h.uc.ListActive(r.Context())
	if err != nil {
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, items)
}

func (h *ProductHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	item, err := h.uc.GetByID(r.Context(), id)
	if err != nil {
		if errors.Is(err, domain.ErrProductNotFound) {
			httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
			return
		}
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, item)
}

func (h *ProductHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Name        string `json:"name"`
		Category    string `json:"category"`
		Description string `json:"description"`
		PriceIDR    int64  `json:"price_idr"`
		Stock       int    `json:"stock"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.WriteError(w, http.StatusBadRequest, "INVALID_PAYLOAD", err.Error())
		return
	}
	if req.Name == "" || req.PriceIDR <= 0 || req.Stock < 0 {
		httputil.WriteError(w, http.StatusBadRequest, "VALIDATION_ERROR", "name, positive price_idr, and non-negative stock are required")
		return
	}

	merchantID := r.Header.Get(middleware.HeaderUserID)
	if merchantID == "" {
		merchantID = "usr_seller_01"
	}

	item, err := h.uc.Create(r.Context(), usecase.CreateProductInput{
		MerchantID:  merchantID,
		Name:        req.Name,
		Category:    req.Category,
		Description: req.Description,
		PriceIDR:    req.PriceIDR,
		Stock:       req.Stock,
	})
	if err != nil {
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusCreated, item)
}

func (h *ProductHandler) ReserveStock(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var req struct {
		Quantity int `json:"quantity"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil || req.Quantity <= 0 {
		httputil.WriteError(w, http.StatusBadRequest, "INVALID_PAYLOAD", "positive quantity is required")
		return
	}

	item, err := h.uc.ReserveStock(r.Context(), id, req.Quantity)
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrProductNotFound):
			httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
		case errors.Is(err, domain.ErrInsufficientStock):
			httputil.WriteError(w, http.StatusConflict, "INSUFFICIENT_STOCK", err.Error())
		case errors.Is(err, domain.ErrProductBlocked):
			httputil.WriteError(w, http.StatusForbidden, "PRODUCT_BLOCKED", err.Error())
		default:
			httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		}
		return
	}
	httputil.WriteJSON(w, http.StatusOK, item)
}

func (h *ProductHandler) Moderate(w http.ResponseWriter, r *http.Request) {
	adminID := r.Header.Get(middleware.HeaderAdminID)
	if adminID == "" {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "missing X-Admin-ID header")
		return
	}

	id := r.PathValue("id")
	var req struct {
		Status domain.ProductStatus `json:"status"`
		Reason string               `json:"reason"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.WriteError(w, http.StatusBadRequest, "INVALID_PAYLOAD", err.Error())
		return
	}
	if req.Status != domain.StatusActive && req.Status != domain.StatusBlocked {
		httputil.WriteError(w, http.StatusBadRequest, "INVALID_STATUS", "status must be ACTIVE or BLOCKED")
		return
	}

	item, err := h.uc.Moderate(r.Context(), id, req.Status)
	if err != nil {
		httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
		return
	}

	log.Printf("[AUDIT] admin_id=%s action=MODERATE_PRODUCT product_id=%s status=%s reason=%q",
		adminID, id, req.Status, req.Reason)
	httputil.WriteJSON(w, http.StatusOK, item)
}
