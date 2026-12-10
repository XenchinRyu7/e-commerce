package httpdelivery

import (
	"errors"
	"net/http"

	"github.com/saefulrdevs/e-commerce/pkg/httputil"
	"github.com/saefulrdevs/e-commerce/pkg/middleware"
	"github.com/saefulrdevs/e-commerce/services/order-service/internal/domain"
	"github.com/saefulrdevs/e-commerce/services/order-service/internal/usecase"
)

type OrderHandler struct {
	uc *usecase.OrderUsecase
}

func NewOrderHandler(uc *usecase.OrderUsecase) *OrderHandler {
	return &OrderHandler{uc: uc}
}

func (h *OrderHandler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /health", h.Health)
	mux.HandleFunc("GET /api/v1/orders", h.List)
	mux.HandleFunc("POST /api/v1/orders", h.Create)
	mux.HandleFunc("PATCH /api/v1/orders/{id}/status", h.UpdateStatus)
}

func (h *OrderHandler) Health(w http.ResponseWriter, _ *http.Request) {
	httputil.WriteJSON(w, http.StatusOK, map[string]string{
		"service": "order-service",
		"status":  "ok",
	})
}

func (h *OrderHandler) List(w http.ResponseWriter, r *http.Request) {
	buyerID := r.Header.Get(middleware.HeaderUserID)
	orders, err := h.uc.ListMyOrders(r.Context(), buyerID)
	if err != nil {
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, orders)
}

func (h *OrderHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req struct {
		ProductID string `json:"product_id"`
		Quantity  int    `json:"quantity"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.WriteError(w, http.StatusBadRequest, "INVALID_PAYLOAD", err.Error())
		return
	}
	if req.ProductID == "" || req.Quantity <= 0 {
		httputil.WriteError(w, http.StatusBadRequest, "VALIDATION_ERROR", "product_id and positive quantity are required")
		return
	}

	buyerID := r.Header.Get(middleware.HeaderUserID)
	if buyerID == "" {
		buyerID = "usr_buyer_01"
	}

	order, err := h.uc.CreateOrder(r.Context(), usecase.CreateOrderInput{
		BuyerID:   buyerID,
		ProductID: req.ProductID,
		Quantity:  req.Quantity,
	})
	if err != nil {
		if errors.Is(err, domain.ErrCatalogReserve) {
			httputil.WriteError(w, http.StatusConflict, "RESERVATION_FAILED", err.Error())
			return
		}
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusCreated, order)
}

func (h *OrderHandler) UpdateStatus(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var req struct {
		Status domain.OrderStatus `json:"status"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.WriteError(w, http.StatusBadRequest, "INVALID_PAYLOAD", err.Error())
		return
	}

	order, err := h.uc.TransitionStatus(r.Context(), id, req.Status)
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrOrderNotFound):
			httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
		case errors.Is(err, domain.ErrInvalidTransition):
			httputil.WriteError(w, http.StatusBadRequest, "INVALID_TRANSITION", err.Error())
		default:
			httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		}
		return
	}
	httputil.WriteJSON(w, http.StatusOK, order)
}
