package httpdelivery

import (
	"errors"
	"log"
	"net/http"

	"product-catalog-service/internal/domain"
	"product-catalog-service/internal/shared/httputil"
	"product-catalog-service/internal/shared/middleware"
	"product-catalog-service/internal/usecase"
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

	// Canonical Seller catalog routes (scoped by X-Shop-ID + shop sub-role permissions)
	mux.HandleFunc("GET /api/v1/seller/products", h.ListSellerProducts)
	mux.HandleFunc("POST /api/v1/seller/products", h.Create)
	mux.HandleFunc("PATCH /api/v1/seller/products/{id}", h.UpdateSellerProduct)
	mux.HandleFunc("DELETE /api/v1/seller/products/{id}", h.DeleteSellerProduct)

	// Backward-compatible Mitra management route aliases
	mux.HandleFunc("GET /api/v1/mitra/products", h.ListSellerProducts)
	mux.HandleFunc("PATCH /api/v1/mitra/products/{id}", h.UpdateSellerProduct)
	mux.HandleFunc("DELETE /api/v1/mitra/products/{id}", h.DeleteSellerProduct)

	// Internal Back-Office routes (reachable only through internal-admin-gateway)
	mux.HandleFunc("GET /internal/v1/products", h.ListAllInternal)
	mux.HandleFunc("PATCH /internal/v1/products/{id}/moderate", h.Moderate)
	mux.HandleFunc("PATCH /internal/v1/products/{id}/category", h.UpdateCategoryInternal)
}

func requireShopCatalogAccess(r *http.Request, write bool) (shopID string, ok bool) {
	shopID = r.Header.Get(middleware.HeaderShopID)
	if shopID == "" {
		return "", false
	}
	if write {
		if middleware.HasPermission(r, "shop:catalog:write") {
			return shopID, true
		}
		role := r.Header.Get(middleware.HeaderShopRole)
		return shopID, role == "SELLER_OWNER" || role == "SELLER_CATALOG_ADMIN"
	}
	if middleware.HasPermission(r, "shop:catalog:read") {
		return shopID, true
	}
	role := r.Header.Get(middleware.HeaderShopRole)
	return shopID, role == "SELLER_OWNER" || role == "SELLER_CATALOG_ADMIN" || role == "SELLER_WAREHOUSE_ADMIN" || role == "SELLER_CHAT_ADMIN"
}

func (h *ProductHandler) ListAllInternal(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get(middleware.HeaderAdminID) == "" {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "missing X-Admin-ID header")
		return
	}
	items, err := h.uc.ListAll(r.Context())
	if err != nil {
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, items)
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
	shopID, ok := requireShopCatalogAccess(r, true)
	if !ok {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "SELLER_OWNER or SELLER_CATALOG_ADMIN role with active shop required")
		return
	}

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

	item, err := h.uc.Create(r.Context(), usecase.CreateProductInput{
		MerchantID:  shopID,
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

func (h *ProductHandler) ListSellerProducts(w http.ResponseWriter, r *http.Request) {
	shopID, ok := requireShopCatalogAccess(r, false)
	if !ok {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "active seller shop membership required")
		return
	}
	items, err := h.uc.ListByMerchant(r.Context(), shopID)
	if err != nil {
		httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		return
	}
	httputil.WriteJSON(w, http.StatusOK, items)
}

func (h *ProductHandler) UpdateSellerProduct(w http.ResponseWriter, r *http.Request) {
	shopID, ok := requireShopCatalogAccess(r, true)
	if !ok {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "SELLER_OWNER or SELLER_CATALOG_ADMIN role required")
		return
	}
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
	item, err := h.uc.Update(r.Context(), r.PathValue("id"), shopID, req.PriceIDR, req.Stock, req.Name, req.Category, req.Description)
	if err != nil {
		switch {
		case errors.Is(err, domain.ErrProductNotFound):
			httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
		case errors.Is(err, domain.ErrNotProductOwner):
			httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", err.Error())
		default:
			httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		}
		return
	}
	httputil.WriteJSON(w, http.StatusOK, item)
}

func (h *ProductHandler) DeleteSellerProduct(w http.ResponseWriter, r *http.Request) {
	shopID, ok := requireShopCatalogAccess(r, true)
	if !ok {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "SELLER_OWNER or SELLER_CATALOG_ADMIN role required")
		return
	}
	if err := h.uc.Delete(r.Context(), r.PathValue("id"), shopID); err != nil {
		switch {
		case errors.Is(err, domain.ErrProductNotFound):
			httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
		case errors.Is(err, domain.ErrNotProductOwner):
			httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", err.Error())
		default:
			httputil.WriteError(w, http.StatusInternalServerError, "INTERNAL_ERROR", err.Error())
		}
		return
	}
	httputil.WriteJSON(w, http.StatusOK, map[string]string{"deleted": r.PathValue("id")})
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

func (h *ProductHandler) UpdateCategoryInternal(w http.ResponseWriter, r *http.Request) {
	adminID := r.Header.Get(middleware.HeaderAdminID)
	if adminID == "" {
		httputil.WriteError(w, http.StatusForbidden, "FORBIDDEN", "missing X-Admin-ID header")
		return
	}
	var req struct {
		Category string `json:"category"`
	}
	if err := httputil.DecodeJSON(r, &req); err != nil || req.Category == "" {
		httputil.WriteError(w, http.StatusBadRequest, "INVALID_PAYLOAD", "category is required")
		return
	}
	item, err := h.uc.UpdateCategory(r.Context(), r.PathValue("id"), req.Category)
	if err != nil {
		httputil.WriteError(w, http.StatusNotFound, "NOT_FOUND", err.Error())
		return
	}
	log.Printf("[AUDIT] admin_id=%s action=UPDATE_CATEGORY product_id=%s category=%q", adminID, item.ID, item.Category)
	httputil.WriteJSON(w, http.StatusOK, item)
}
