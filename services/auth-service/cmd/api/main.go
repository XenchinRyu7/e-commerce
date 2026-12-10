package main

import (
	"log"
	"net/http"
	"os"
	"time"

	"auth-service/internal/shared/middleware"
	httpdelivery "auth-service/internal/delivery/http"
	"auth-service/internal/repository"
	"auth-service/internal/usecase"
)

func main() {
	port := getEnv("PORT", "8081")
	jwtSecret := getEnv("JWT_SECRET", "dev-secret-change-in-production")

	// Dependency Injection (Clean Architecture wiring)
	userRepo := repository.NewMemoryUserRepository()
	authUC := usecase.NewAuthUsecase(userRepo, jwtSecret, 24*time.Hour)
	authHandler := httpdelivery.NewAuthHandler(authUC)

	mux := http.NewServeMux()
	authHandler.RegisterRoutes(mux)

	handler := middleware.Chain(mux,
		middleware.RequestID,
		middleware.Logger("auth-service"),
		middleware.CORS,
	)

	log.Printf("auth-service listening on :%s", port)
	if err := http.ListenAndServe(":"+port, handler); err != nil {
		log.Fatalf("auth-service failed: %v", err)
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
