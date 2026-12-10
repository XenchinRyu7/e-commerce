package httpdelivery

import (
	"encoding/json"
	"net/http"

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
}

func (h *ShippingHandler) Health(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"service": "shipping-service", "status": "ok"})
}

func (h *ShippingHandler) Rates(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, h.uc.ListRates())
}

func (h *ShippingHandler) List(w http.ResponseWriter, r *http.Request) {
	items, _ := h.uc.ListShipments(r.Context())
	writeJSON(w, http.StatusOK, items)
}

func (h *ShippingHandler) RequestPickup(w http.ResponseWriter, r *http.Request) {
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
