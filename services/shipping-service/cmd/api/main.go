package main

import (
	"log"
	"net/http"
	"os"

	httpdelivery "shipping-service/internal/delivery/http"
	"shipping-service/internal/repository"
	"shipping-service/internal/usecase"
)

func main() {
	port := getEnv("PORT", "8086")
	orderURL := getEnv("ORDER_SERVICE_URL", "http://localhost:8083")

	repo := repository.NewMemoryShippingRepository()
	notifier := repository.NewHTTPOrderShipNotifier(orderURL)
	uc := usecase.NewShippingUsecase(repo, notifier)
	handler := httpdelivery.NewShippingHandler(uc)

	mux := http.NewServeMux()
	handler.RegisterRoutes(mux)

	log.Printf("shipping-service listening on :%s (order=%s)", port, orderURL)
	if err := http.ListenAndServe(":"+port, mux); err != nil {
		log.Fatalf("shipping-service failed: %v", err)
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
