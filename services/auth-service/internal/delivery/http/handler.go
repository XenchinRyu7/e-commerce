package httpdelivery

import (
	"errors"
	"net/http"

	"auth-service/internal/domain"
	"auth-service/internal/shared/httputil"
	"auth-service/internal/shared/middleware"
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

	// Public-zone auth & shop membership endpoints
	mux.HandleFunc("POST /api/v1/auth/register", h.Register)
	mux.HandleFunc("POST /api/v1/auth/login", h.Login)
	mux.HandleFunc("GET /api/v1/auth/me", h.Me)
	mux.HandleFunc("POST /api/v1/auth/open-shop", h.OpenShop)
	mux.HandleFunc("POST /api/v1/auth/upgrade-mitra", h.OpenShop) // backward-compatible alias
	mux.HandleFunc("POST /api/v1/auth/switch-shop", h.SwitchShop)

	mux.HandleFunc("GET /api/v1/shops/{shop_id}/members", h.ListShopMembers)
	mux.HandleFunc("POST /api/v1/shops/{shop_id}/members", h.AddShopMember)
	mux.HandleFunc("PATCH /api/v1/shops/{shop_id}/members/{member_id}", h.UpdateShopMember)
	mux.HandleFunc("DELETE /api/v1/shops/{shop_id}/members/{member_id}", h.RemoveShopMember)

	// Internal Back-Office endpoints (reachable only through internal-admin-gateway)
	mux.HandleFunc("GET /internal/v1/users", h.ListUsersInternal)
	mux.HandleFunc("PATCH /internal/v1/users/{id}/status", h.SetUserStatusInternal)
	mux.HandleFunc("GET /internal/v1/shops", h.ListShopsInternal)
	mux.HandleFunc("PATCH /internal/v1/shops/{id}/status", h.SetShopStatusInternal)
}

func (h *AuthHandler) Health(w http.ResponseWriter, _ *http.Request) {
	httputil.WriteJSON(w, http.StatusOK, map[string]string{
		"service": "auth-service",
		"status":  "ok",
	})
}

func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Password string `json:"password"`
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
	})
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrWeakPassword):
			httputil.WriteError(w, http.StatusBadRequest, "WEAK_PASSWORD", err.Error())
		case errors.Is(err, domain.ErrEmailAlreadyExists):
			httputil.WriteError(w, http.StatusConflict, "EMAIL_EXISTS", err.Error())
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
		switch {
		case errors.Is(err, domain.ErrAccountFrozen):
			httputil.WriteError(w, http.StatusForbidden, "ACCOUNT_FROZEN", err.Error())
		case errors.Is(err, domain.ErrInvalidCredentials):
			httputil.WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", err.Error())
		default:
			httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		}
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

	user, err := h.uc.GetProfile(r.Context(), userID, r.Header.Get(middleware.HeaderShopID))
	if err != nil {
		httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, user)
}

func (h *AuthHandler) OpenShop(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get(middleware.HeaderUserID)
	if userID == "" {
		httputil.WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	var req struct {
		ShopName string          `json:"shop_name"`
		ShopCity string          `json:"shop_city"`
		Tier     domain.ShopTier `json:"tier"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil || req.ShopName == "" || req.ShopCity == "" {
		httputil.WriteError(w, http.StatusBadRequest, "VALIDATION_ERROR", "shop_name and shop_city are required")
		return
	}
	res, err := h.uc.OpenShop(r.Context(), usecase.OpenShopInput{
		UserID:   userID,
		ShopName: req.ShopName,
		ShopCity: req.ShopCity,
		Tier:     req.Tier,
	})
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrAccountFrozen):
			httputil.WriteError(w, http.StatusForbidden, "ACCOUNT_FROZEN", err.Error())
		case errors.Is(err, domain.ErrUserNotFound):
			httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
		default:
			httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		}
		return
	}
	httputil.WriteJSON(w, http.StatusOK, res)
}

func (h *AuthHandler) SwitchShop(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get(middleware.HeaderUserID)
	if userID == "" {
		httputil.WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	var req struct {
		ShopID string `json:"shop_id"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.WriteError(w, http.StatusBadRequest, "INVALID_PAYLOAD", err.Error())
		return
	}
	res, err := h.uc.SwitchShop(r.Context(), userID, req.ShopID)
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrShopNotFound):
			httputil.WriteError(w, http.StatusNotFound, "SHOP_NOT_FOUND", err.Error())
		case errors.Is(err, domain.ErrShopInactive), errors.Is(err, domain.ErrNotShopMember), errors.Is(err, domain.ErrAccountFrozen):
			httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", err.Error())
		default:
			httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		}
		return
	}
	httputil.WriteJSON(w, http.StatusOK, res)
}

func (h *AuthHandler) ListShopMembers(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get(middleware.HeaderUserID)
	if userID == "" {
		httputil.WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	members, err := h.uc.ListShopMembers(r.Context(), userID, r.PathValue("shop_id"))
	if err != nil {
		writeShopError(w, err)
		return
	}
	httputil.WriteJSON(w, http.StatusOK, members)
}

func (h *AuthHandler) AddShopMember(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get(middleware.HeaderUserID)
	if userID == "" {
		httputil.WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	var req struct {
		Email string          `json:"email"`
		Role  domain.ShopRole `json:"role"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil || req.Email == "" || req.Role == "" {
		httputil.WriteError(w, http.StatusBadRequest, "VALIDATION_ERROR", "email and valid seller sub-role are required")
		return
	}
	member, err := h.uc.AddShopMember(r.Context(), usecase.AddShopMemberInput{
		ShopID:      r.PathValue("shop_id"),
		ActorUserID: userID,
		MemberEmail: req.Email,
		Role:        req.Role,
	})
	if err != nil {
		writeShopError(w, err)
		return
	}
	httputil.WriteJSON(w, http.StatusCreated, member)
}

func (h *AuthHandler) UpdateShopMember(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get(middleware.HeaderUserID)
	if userID == "" {
		httputil.WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	var req struct {
		Role   domain.ShopRole `json:"role"`
		Active *bool           `json:"active"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil || (req.Role == "" && req.Active == nil) {
		httputil.WriteError(w, http.StatusBadRequest, "VALIDATION_ERROR", "role or active flag is required")
		return
	}
	member, err := h.uc.UpdateShopMember(r.Context(), usecase.UpdateShopMemberInput{
		ShopID:      r.PathValue("shop_id"),
		ActorUserID: userID,
		MemberID:    r.PathValue("member_id"),
		Role:        req.Role,
		Active:      req.Active,
	})
	if err != nil {
		writeShopError(w, err)
		return
	}
	httputil.WriteJSON(w, http.StatusOK, member)
}

func (h *AuthHandler) RemoveShopMember(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get(middleware.HeaderUserID)
	if userID == "" {
		httputil.WriteError(w, http.StatusUnauthorized, "UNAUTHORIZED", "missing authenticated user context")
		return
	}
	if err := h.uc.RemoveShopMember(r.Context(), userID, r.PathValue("shop_id"), r.PathValue("member_id")); err != nil {
		writeShopError(w, err)
		return
	}
	httputil.WriteJSON(w, http.StatusOK, map[string]string{"removed": r.PathValue("member_id")})
}

func (h *AuthHandler) ListUsersInternal(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get(middleware.HeaderAdminID) == "" {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "missing X-Admin-ID header")
		return
	}
	users, err := h.uc.ListUsers(r.Context())
	if err != nil {
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, users)
}

func (h *AuthHandler) SetUserStatusInternal(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get(middleware.HeaderAdminID) == "" {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "missing X-Admin-ID header")
		return
	}
	var req struct {
		Status domain.AccountStatus `json:"status"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil || req.Status == "" {
		httputil.WriteError(w, http.StatusBadRequest, "VALIDATION_ERROR", "status must be ACTIVE or FROZEN")
		return
	}
	user, err := h.uc.SetUserStatus(r.Context(), r.PathValue("id"), req.Status)
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrUserNotFound):
			httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
		case errors.Is(err, domain.ErrInvalidRole):
			httputil.WriteError(w, http.StatusBadRequest, "INVALID_STATUS", "status must be ACTIVE or FROZEN")
		default:
			httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		}
		return
	}
	httputil.WriteJSON(w, http.StatusOK, user)
}

func (h *AuthHandler) ListShopsInternal(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get(middleware.HeaderAdminID) == "" {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "missing X-Admin-ID header")
		return
	}
	shops, err := h.uc.ListShops(r.Context())
	if err != nil {
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, shops)
}

func (h *AuthHandler) SetShopStatusInternal(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get(middleware.HeaderAdminID) == "" {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "missing X-Admin-ID header")
		return
	}
	var req struct {
		Active bool `json:"active"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.WriteError(w, http.StatusBadRequest, "VALIDATION_ERROR", "active boolean is required")
		return
	}
	shop, err := h.uc.SetShopActive(r.Context(), r.PathValue("id"), req.Active)
	if err != nil {
		if errors.Is(err, domain.ErrShopNotFound) {
			httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
			return
		}
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, shop)
}

func writeShopError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, domain.ErrInvalidShopRole):
		httputil.WriteError(w, http.StatusBadRequest, "INVALID_SHOP_ROLE", err.Error())
	case errors.Is(err, domain.ErrLastShopOwner):
		httputil.WriteError(w, http.StatusBadRequest, "LAST_SHOP_OWNER", err.Error())
	case errors.Is(err, domain.ErrShopNotFound), errors.Is(err, domain.ErrUserNotFound), errors.Is(err, domain.ErrMemberNotFound):
		httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
	case errors.Is(err, domain.ErrMemberExists):
		httputil.WriteError(w, http.StatusConflict, "MEMBER_EXISTS", err.Error())
	case errors.Is(err, domain.ErrNotShopMember), errors.Is(err, domain.ErrShopForbidden), errors.Is(err, domain.ErrShopInactive), errors.Is(err, domain.ErrAccountFrozen):
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", err.Error())
	default:
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
	}
}
