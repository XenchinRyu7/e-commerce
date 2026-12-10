package main

import (
	"log"
	"net/http"
	"os"

	"github.com/saefulrdevs/e-commerce/pkg/middleware"
	httpdelivery "github.com/saefulrdevs/e-commerce/services/product-catalog-service/internal/delivery/http"
	"github.com/saefulrdevs/e-commerce/services/product-catalog-service/internal/repository"
	"github.com/saefulrdevs/e-commerce/services/product-catalog-service/internal/usecase"
)

func main() {
	port := getEnv("PORT", "8082")

	repo := repository.NewMemoryProductRepository()
	uc := usecase.NewProductUsecase(repo)
	handler := httpdelivery.NewProductHandler(uc)

	mux := http.NewServeMux()
	handler.RegisterRoutes(mux)

	wrapped := middleware.Chain(mux,
		middleware.RequestID,
		middleware.Logger("product-catalog-service"),
		middleware.CORS,
	)

	log.Printf("product-catalog-service listening on :%s", port)
	if err := http.ListenAndServe(":"+port, wrapped); err != nil {
		log.Fatalf("product-catalog-service failed: %v", err)
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
