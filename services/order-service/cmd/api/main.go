package main

import (
	"log"
	"net/http"
	"os"

	"github.com/saefulrdevs/e-commerce/pkg/middleware"
	httpdelivery "github.com/saefulrdevs/e-commerce/services/order-service/internal/delivery/http"
	"github.com/saefulrdevs/e-commerce/services/order-service/internal/repository"
	"github.com/saefulrdevs/e-commerce/services/order-service/internal/usecase"
)

func main() {
	port := getEnv("PORT", "8083")
	catalogURL := getEnv("CATALOG_SERVICE_URL", "http://localhost:8082")

	repo := repository.NewMemoryOrderRepository()
	catalogClient := repository.NewHTTPCatalogClient(catalogURL)
	uc := usecase.NewOrderUsecase(repo, catalogClient)
	handler := httpdelivery.NewOrderHandler(uc)

	mux := http.NewServeMux()
	handler.RegisterRoutes(mux)

	wrapped := middleware.Chain(mux,
		middleware.RequestID,
		middleware.Logger("order-service"),
		middleware.CORS,
	)

	log.Printf("order-service listening on :%s (catalog=%s)", port, catalogURL)
	if err := http.ListenAndServe(":"+port, wrapped); err != nil {
		log.Fatalf("order-service failed: %v", err)
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
