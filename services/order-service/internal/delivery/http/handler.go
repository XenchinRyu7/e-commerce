package httpdelivery

import (
	"errors"
	"net/http"

	"order-service/internal/domain"
	"order-service/internal/shared/httputil"
	"order-service/internal/shared/middleware"
	"order-service/internal/usecase"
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

	// Canonical Seller order routes (scoped by X-Shop-ID + shop sub-role permissions)
	mux.HandleFunc("GET /api/v1/seller/orders", h.ListSellerOrders)
	mux.HandleFunc("PATCH /api/v1/seller/orders/{id}/status", h.UpdateSellerOrderStatus)

	// Backward-compatible Mitra aliases
	mux.HandleFunc("GET /api/v1/mitra/orders", h.ListSellerOrders)
	mux.HandleFunc("PATCH /api/v1/mitra/orders/{id}/status", h.UpdateSellerOrderStatus)

	// Internal Back-Office routes (reachable only through internal-admin-gateway)
	mux.HandleFunc("GET /internal/v1/orders", h.ListAllInternal)
	mux.HandleFunc("PATCH /internal/v1/orders/{id}/status", h.OverrideStatusInternal)
}

func requireShopOrderAccess(r *http.Request, write bool) (shopID string, ok bool) {
	shopID = r.Header.Get(middleware.HeaderShopID)
	if shopID == "" {
		return "", false
	}
	if write {
		if middleware.HasPermission(r, "shop:orders:write") {
			return shopID, true
		}
		role := r.Header.Get(middleware.HeaderShopRole)
		return shopID, role == "SELLER_OWNER" || role == "SELLER_WAREHOUSE_ADMIN"
	}
	if middleware.HasPermission(r, "shop:orders:read") {
		return shopID, true
	}
	role := r.Header.Get(middleware.HeaderShopRole)
	return shopID, role == "SELLER_OWNER" || role == "SELLER_WAREHOUSE_ADMIN" || role == "SELLER_CHAT_ADMIN"
}

func (h *OrderHandler) ListSellerOrders(w http.ResponseWriter, r *http.Request) {
	shopID, ok := requireShopOrderAccess(r, false)
	if !ok {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "SELLER_OWNER, SELLER_WAREHOUSE_ADMIN, or SELLER_CHAT_ADMIN role required")
		return
	}
	orders, err := h.uc.ListMerchantOrders(r.Context(), shopID)
	if err != nil {
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, orders)
}

func (h *OrderHandler) UpdateSellerOrderStatus(w http.ResponseWriter, r *http.Request) {
	shopID, ok := requireShopOrderAccess(r, true)
	if !ok {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "SELLER_OWNER or SELLER_WAREHOUSE_ADMIN role required")
		return
	}
	var req struct {
		Status domain.OrderStatus `json:"status"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil || req.Status == "" {
		httputil.WriteError(w, http.StatusBadRequest, "INVALID_PAYLOAD", "status is required")
		return
	}
	order, err := h.uc.TransitionMerchantStatus(r.Context(), r.PathValue("id"), shopID, req.Status)
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrOrderNotFound):
			httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
		case errors.Is(err, domain.ErrOrderForbidden):
			httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", err.Error())
		case errors.Is(err, domain.ErrInvalidTransition):
			httputil.WriteError(w, http.StatusBadRequest, "INVALID_TRANSITION", err.Error())
		default:
			httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		}
		return
	}
	httputil.WriteJSON(w, http.StatusOK, order)
}

func (h *OrderHandler) OverrideStatusInternal(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get(middleware.HeaderAdminID) == "" {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "missing X-Admin-ID header")
		return
	}
	var req struct {
		Status domain.OrderStatus `json:"status"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil || req.Status == "" {
		httputil.WriteError(w, http.StatusBadRequest, "INVALID_PAYLOAD", "status is required")
		return
	}
	order, err := h.uc.ForceStatus(r.Context(), r.PathValue("id"), req.Status)
	if err != nil {
		httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, order)
}

func (h *OrderHandler) ListAllInternal(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get(middleware.HeaderAdminID) == "" {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "missing X-Admin-ID header")
		return
	}
	orders, err := h.uc.ListMyOrders(r.Context(), "")
	if err != nil {
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, orders)
}

func (h *OrderHandler) Health(w http.ResponseWriter, _ *http.Request) {
	httputil.WriteJSON(w, http.StatusOK, map[string]string{
		"service": "order-service",
		"status":  "ok",
	})
}

func (h *OrderHandler) List(w http.ResponseWriter, r *http.Request) {
	buyerID := r.Header.Get(middleware.HeaderUserID)
	if buyerID == "" {
		httputil.WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	orders, err := h.uc.ListMyOrders(r.Context(), buyerID)
	if err != nil {
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, orders)
}

func (h *OrderHandler) Create(w http.ResponseWriter, r *http.Request) {
	buyerID := r.Header.Get(middleware.HeaderUserID)
	if buyerID == "" {
		httputil.WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}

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
