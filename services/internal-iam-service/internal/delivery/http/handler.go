package httpdelivery

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"

	"internal-iam-service/internal/domain"
	"internal-iam-service/internal/usecase"
)

type Handler struct {
	auth  *usecase.AuthUsecase
	audit *usecase.AuditUsecase
}

func NewHandler(auth *usecase.AuthUsecase, audit *usecase.AuditUsecase) *Handler {
	return &Handler{auth: auth, audit: audit}
}

func (h *Handler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /health", h.health)
	mux.HandleFunc("POST /internal/v1/auth/login", h.login)
	mux.HandleFunc("GET /internal/v1/auth/me", h.me)
	mux.HandleFunc("GET /internal/v1/staff", h.listStaff)
	mux.HandleFunc("POST /internal/v1/audit-logs", h.recordAudit)
	mux.HandleFunc("GET /internal/v1/audit-logs", h.listAudit)
}

func (h *Handler) health(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"service": "internal-iam-service", "status": "ok"})
}

func (h *Handler) login(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Email == "" || req.Password == "" {
		writeErr(w, http.StatusBadRequest, "INVALID_PAYLOAD", "email and password are required")
		return
	}
	res, err := h.auth.Login(r.Context(), req.Email, req.Password)
	switch {
	case errors.Is(err, domain.ErrStaffInactive):
		writeErr(w, http.StatusForbidden, "STAFF_INACTIVE", err.Error())
	case err != nil:
		writeErr(w, http.StatusUnauthorized, "UNAUTHORIZED", domain.ErrInvalidCredentials.Error())
	default:
		writeJSON(w, http.StatusOK, res)
	}
}

func (h *Handler) me(w http.ResponseWriter, r *http.Request) {
	s, err := h.auth.Me(r.Context(), r.Header.Get("X-Admin-ID"))
	if err != nil {
		writeErr(w, http.StatusUnauthorized, "UNAUTHORIZED", "unknown staff identity")
		return
	}
	writeJSON(w, http.StatusOK, s)
}

func (h *Handler) listStaff(w http.ResponseWriter, r *http.Request) {
	items, err := h.auth.ListStaff(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	writeJSON(w, http.StatusOK, items)
}

func (h *Handler) recordAudit(w http.ResponseWriter, r *http.Request) {
	var req domain.AuditEntry
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.ActorID == "" || req.Path == "" {
		writeErr(w, http.StatusBadRequest, "INVALID_PAYLOAD", "actor_id and path are required")
		return
	}
	e, err := h.audit.Record(r.Context(), req)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, e)
}

func (h *Handler) listAudit(w http.ResponseWriter, r *http.Request) {
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	items, err := h.audit.List(r.Context(), limit)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	writeJSON(w, http.StatusOK, items)
}
