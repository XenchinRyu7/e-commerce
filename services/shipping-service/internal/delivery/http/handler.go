package httpdelivery

import (
	"encoding/json"
	"net/http"
	"strings"

	"shipping-service/internal/usecase"
)

type ShippingHandler struct {
	uc *usecase.ShippingUsecase
}

func NewShippingHandler(uc *usecase.ShippingUsecase) *ShippingHandler {
	return &ShippingHandler{uc: uc}
}

func (h *ShippingHandler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /health", h.Health)
	mux.HandleFunc("GET /api/v1/shipping/rates", h.Rates)
	mux.HandleFunc("GET /api/v1/shipping/shipments", h.List)
	mux.HandleFunc("POST /api/v1/shipping/shipments", h.RequestPickup)
	mux.HandleFunc("POST /api/v1/seller/shipping/shipments", h.RequestSellerPickup)

	// Internal Back-Office routes (reachable only through internal-admin-gateway for LOGISTICS_OPS / CS_AGENT / SUPER_ADMIN)
	mux.HandleFunc("GET /internal/v1/shipments", h.ListInternal)
	mux.HandleFunc("GET /internal/v1/shipping/rates", h.RatesInternal)
}

func (h *ShippingHandler) Health(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"service": "shipping-service", "status": "ok"})
}

func (h *ShippingHandler) Rates(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, h.uc.ListRates())
}

func (h *ShippingHandler) List(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get("X-User-ID") == "" {
		writeErr(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	items, _ := h.uc.ListShipments(r.Context())
	writeJSON(w, http.StatusOK, items)
}

func (h *ShippingHandler) RequestPickup(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get("X-User-ID") == "" {
		writeErr(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	h.createPickup(w, r)
}

func (h *ShippingHandler) RequestSellerPickup(w http.ResponseWriter, r *http.Request) {
	shopID := r.Header.Get("X-Shop-ID")
	role := r.Header.Get("X-Shop-Role")
	perms := r.Header.Get("X-User-Permissions")
	canShip := strings.Contains(perms, "shop:shipping:write") || role == "SELLER_OWNER" || role == "SELLER_WAREHOUSE_ADMIN"
	if shopID == "" || !canShip {
		writeErr(w, http.StatusForbidden, "FORBIDDEN", "SELLER_OWNER or SELLER_WAREHOUSE_ADMIN role required")
		return
	}
	h.createPickup(w, r)
}

func (h *ShippingHandler) createPickup(w http.ResponseWriter, r *http.Request) {
	var req struct {
		OrderID     string `json:"order_id"`
		CourierCode string `json:"courier_code"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.OrderID == "" {
		writeErr(w, http.StatusBadRequest, "INVALID_PAYLOAD", "order_id is required")
		return
	}
	s, err := h.uc.RequestPickup(r.Context(), req.OrderID, req.CourierCode)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, s)
}

func (h *ShippingHandler) ListInternal(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get("X-Admin-ID") == "" {
		writeErr(w, http.StatusForbidden, "FORBIDDEN", "missing X-Admin-ID header")
		return
	}
	items, _ := h.uc.ListShipments(r.Context())
	writeJSON(w, http.StatusOK, items)
}

func (h *ShippingHandler) RatesInternal(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get("X-Admin-ID") == "" {
		writeErr(w, http.StatusForbidden, "FORBIDDEN", "missing X-Admin-ID header")
		return
	}
	writeJSON(w, http.StatusOK, h.uc.ListRates())
}

func writeJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(map[string]interface{}{"success": true, "data": data})
}

func writeErr(w http.ResponseWriter, status int, code, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(map[string]interface{}{
		"success": false,
		"error":   map[string]string{"code": code, "message": msg},
	})
}
