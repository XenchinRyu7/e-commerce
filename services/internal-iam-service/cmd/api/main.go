package main

import (
	"log"
	"net/http"
	"os"
	"time"

	httpdelivery "internal-iam-service/internal/delivery/http"
	"internal-iam-service/internal/repository"
	"internal-iam-service/internal/usecase"
)

func main() {
	port := getEnv("PORT", "8087")
	secret := getEnv("INTERNAL_JWT_SECRET", "dev-internal-secret-change-me")

	staffRepo := repository.NewMemoryStaffRepository()
	auditRepo := repository.NewMemoryAuditRepository()

	handler := httpdelivery.NewHandler(
		usecase.NewAuthUsecase(staffRepo, secret, 8*time.Hour),
		usecase.NewAuditUsecase(auditRepo),
	)

	mux := http.NewServeMux()
	handler.RegisterRoutes(mux)

	log.Printf("internal-iam-service listening on :%s", port)
	if err := http.ListenAndServe(":"+port, mux); err != nil {
		log.Fatalf("internal-iam-service failed: %v", err)
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
