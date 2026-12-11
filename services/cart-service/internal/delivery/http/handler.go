package httpdelivery

import (
	"encoding/json"
	"net/http"

	"cart-service/internal/domain"
	"cart-service/internal/usecase"
)

type CartHandler struct {
	uc *usecase.CartUsecase
}

func NewCartHandler(uc *usecase.CartUsecase) *CartHandler {
	return &CartHandler{uc: uc}
}

func (h *CartHandler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /health", h.Health)
	mux.HandleFunc("GET /api/v1/cart", h.Get)
	mux.HandleFunc("POST /api/v1/cart/items", h.AddItem)
	mux.HandleFunc("DELETE /api/v1/cart/items/{product_id}", h.RemoveItem)
	mux.HandleFunc("DELETE /api/v1/cart", h.Clear)
}

func (h *CartHandler) Health(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"service": "cart-service", "status": "ok"})
}

func (h *CartHandler) Get(w http.ResponseWriter, r *http.Request) {
	buyerID := r.Header.Get("X-User-ID")
	if buyerID == "" {
		writeErr(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	cart, err := h.uc.GetCart(r.Context(), buyerID)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	writeJSON(w, http.StatusOK, cart)
}

func (h *CartHandler) AddItem(w http.ResponseWriter, r *http.Request) {
	buyerID := r.Header.Get("X-User-ID")
	if buyerID == "" {
		writeErr(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	var req domain.CartItem
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.ProductID == "" {
		writeErr(w, http.StatusBadRequest, "INVALID_PAYLOAD", "product_id is required")
		return
	}
	cart, err := h.uc.AddItem(r.Context(), buyerID, req)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	writeJSON(w, http.StatusOK, cart)
}

func (h *CartHandler) RemoveItem(w http.ResponseWriter, r *http.Request) {
	buyerID := r.Header.Get("X-User-ID")
	if buyerID == "" {
		writeErr(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	productID := r.PathValue("product_id")
	cart, err := h.uc.RemoveItem(r.Context(), buyerID, productID)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	writeJSON(w, http.StatusOK, cart)
}

func (h *CartHandler) Clear(w http.ResponseWriter, r *http.Request) {
	buyerID := r.Header.Get("X-User-ID")
	if buyerID == "" {
		writeErr(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	_ = h.uc.Clear(r.Context(), buyerID)
	writeJSON(w, http.StatusOK, map[string]string{"status": "cleared"})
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
