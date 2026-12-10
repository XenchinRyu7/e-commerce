package main

import (
	"log"
	"net/http"
	"os"

	"internal-admin-gateway/internal/proxy"
)

func main() {
	port := getEnv("PORT", "8090")
	jwtSecret := getEnv("JWT_SECRET", "dev-secret-change-in-production")

	router := proxy.NewRouter(
		jwtSecret,
		getEnv("CATALOG_SERVICE_URL", "http://localhost:8082"),
		getEnv("ORDER_SERVICE_URL", "http://localhost:8083"),
	)

	log.Printf("internal-admin-gateway listening on :%s", port)
	if err := http.ListenAndServe(":"+port, router); err != nil {
		log.Fatalf("internal-admin-gateway failed: %v", err)
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
