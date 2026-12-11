package httpdelivery

import (
	"encoding/json"
	"errors"
	"net/http"

	"payment-service/internal/domain"
	"payment-service/internal/usecase"
)

type PaymentHandler struct {
	uc *usecase.PaymentUsecase
}

func NewPaymentHandler(uc *usecase.PaymentUsecase) *PaymentHandler {
	return &PaymentHandler{uc: uc}
}

func (h *PaymentHandler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /health", h.Health)
	mux.HandleFunc("GET /api/v1/payments", h.List)
	mux.HandleFunc("POST /api/v1/payments", h.Create)
	mux.HandleFunc("POST /api/v1/payments/{id}/pay", h.ConfirmPay)

	// Internal Back-Office route (reachable only through internal-admin-gateway)
	mux.HandleFunc("GET /internal/v1/payments", h.ListAllInternal)
}

func (h *PaymentHandler) ListAllInternal(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get("X-Admin-ID") == "" {
		writeErr(w, http.StatusForbidden, "FORBIDDEN", "missing X-Admin-ID header")
		return
	}
	items, _ := h.uc.ListByBuyer(r.Context(), "")
	writeJSON(w, http.StatusOK, items)
}

func (h *PaymentHandler) Health(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"service": "payment-service", "status": "ok"})
}

func (h *PaymentHandler) List(w http.ResponseWriter, r *http.Request) {
	buyerID := r.Header.Get("X-User-ID")
	if buyerID == "" {
		writeErr(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	items, _ := h.uc.ListByBuyer(r.Context(), buyerID)
	writeJSON(w, http.StatusOK, items)
}

func (h *PaymentHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req struct {
		OrderID   string `json:"order_id"`
		Method    string `json:"method"`
		AmountIDR int64  `json:"amount_idr"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.OrderID == "" || req.AmountIDR <= 0 {
		writeErr(w, http.StatusBadRequest, "INVALID_PAYLOAD", "order_id and positive amount_idr are required")
		return
	}
	buyerID := r.Header.Get("X-User-ID")
	if buyerID == "" {
		writeErr(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}

	p, err := h.uc.CreateInvoice(r.Context(), usecase.CreatePaymentInput{
		OrderID:   req.OrderID,
		BuyerID:   buyerID,
		Method:    req.Method,
		AmountIDR: req.AmountIDR,
	})
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, p)
}

func (h *PaymentHandler) ConfirmPay(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	p, err := h.uc.ConfirmPayment(r.Context(), id)
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrPaymentNotFound):
			writeErr(w, http.StatusNotFound, "NOT_FOUND", err.Error())
		case errors.Is(err, domain.ErrAlreadyPaid):
			writeErr(w, http.StatusConflict, "ALREADY_PAID", err.Error())
		default:
			writeErr(w, http.StatusBadGateway, "ORDER_CALLBACK_FAILED", err.Error())
		}
		return
	}
	writeJSON(w, http.StatusOK, p)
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
