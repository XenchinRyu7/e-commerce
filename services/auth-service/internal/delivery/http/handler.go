package httpdelivery

import (
	"errors"
	"net/http"

	"auth-service/internal/shared/httputil"
	"auth-service/internal/shared/middleware"
	"auth-service/internal/domain"
	"auth-service/internal/usecase"
)

type AuthHandler struct {
	uc *usecase.AuthUsecase
}

func NewAuthHandler(uc *usecase.AuthUsecase) *AuthHandler {
	return &AuthHandler{uc: uc}
}

func (h *AuthHandler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /health", h.Health)
	mux.HandleFunc("POST /api/v1/auth/register", h.Register)
	mux.HandleFunc("POST /api/v1/auth/login", h.Login)
	mux.HandleFunc("GET /api/v1/auth/me", h.Me)
	mux.HandleFunc("POST /api/v1/auth/upgrade-mitra", h.UpgradeMitra)
}

func (h *AuthHandler) Health(w http.ResponseWriter, _ *http.Request) {
	httputil.WriteJSON(w, http.StatusOK, map[string]string{
		"service": "auth-service",
		"status":  "ok",
	})
}

func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Name     string      `json:"name"`
		Email    string      `json:"email"`
		Password string      `json:"password"`
		Role     domain.Role `json:"role"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.WriteError(w, http.StatusBadRequest, "INVALID_PAYLOAD", err.Error())
		return
	}
	if req.Name == "" || req.Email == "" || req.Password == "" {
		httputil.WriteError(w, http.StatusBadRequest, "VALIDATION_ERROR", "name, email, and password are required")
		return
	}

	res, err := h.uc.Register(r.Context(), usecase.RegisterInput{
		Name:     req.Name,
		Email:    req.Email,
		Password: req.Password,
		Role:     req.Role,
	})
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrWeakPassword):
			httputil.WriteError(w, http.StatusBadRequest, "WEAK_PASSWORD", err.Error())
		case errors.Is(err, domain.ErrEmailAlreadyExists):
			httputil.WriteError(w, http.StatusConflict, "EMAIL_EXISTS", err.Error())
		case errors.Is(err, domain.ErrInvalidRole):
			httputil.WriteError(w, http.StatusBadRequest, "INVALID_ROLE", err.Error())
		default:
			httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		}
		return
	}

	httputil.WriteJSON(w, http.StatusCreated, res)
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.WriteError(w, http.StatusBadRequest, "INVALID_PAYLOAD", err.Error())
		return
	}

	res, err := h.uc.Login(r.Context(), req.Email, req.Password)
	if err != nil {
		if errors.Is(err, domain.ErrInvalidCredentials) {
			httputil.WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", err.Error())
			return
		}
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}

	httputil.WriteJSON(w, http.StatusOK, res)
}

func (h *AuthHandler) Me(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get(middleware.HeaderUserID)
	if userID == "" {
		httputil.WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}

	user, err := h.uc.GetProfile(r.Context(), userID)
	if err != nil {
		httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, user)
}

func (h *AuthHandler) UpgradeMitra(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get(middleware.HeaderUserID)
	if userID == "" {
		httputil.WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	var req struct {
		ShopName string `json:"shop_name"`
		ShopCity string `json:"shop_city"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil || req.ShopName == "" || req.ShopCity == "" {
		httputil.WriteError(w, http.StatusBadRequest, "VALIDATION_ERROR", "shop_name and shop_city are required")
		return
	}
	res, err := h.uc.UpgradeToMitra(r.Context(), userID, req.ShopName, req.ShopCity)
	if err != nil {
		if errors.Is(err, domain.ErrAlreadyMitra) {
			httputil.WriteError(w, http.StatusConflict, "ALREADY_MITRA", err.Error())
			return
		}
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, res)
}
