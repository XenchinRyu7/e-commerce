package main

import (
	"log"
	"net/http"
	"os"

	httpdelivery "payment-service/internal/delivery/http"
	"payment-service/internal/repository"
	"payment-service/internal/usecase"
)

func main() {
	port := getEnv("PORT", "8085")
	orderURL := getEnv("ORDER_SERVICE_URL", "http://localhost:8083")

	repo := repository.NewMemoryPaymentRepository()
	notifier := repository.NewHTTPOrderNotifier(orderURL)
	uc := usecase.NewPaymentUsecase(repo, notifier)
	handler := httpdelivery.NewPaymentHandler(uc)

	mux := http.NewServeMux()
	handler.RegisterRoutes(mux)

	log.Printf("payment-service listening on :%s (order=%s)", port, orderURL)
	if err := http.ListenAndServe(":"+port, mux); err != nil {
		log.Fatalf("payment-service failed: %v", err)
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
