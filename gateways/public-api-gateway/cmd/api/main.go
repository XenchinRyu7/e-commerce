package main

import (
	"log"
	"net/http"
	"os"

	"public-api-gateway/internal/proxy"
)

func main() {
	port := getEnv("PORT", "8080")
	jwtSecret := getEnv("JWT_SECRET", "dev-secret-change-in-production")

	router := proxy.NewRouter(jwtSecret, proxy.Upstreams{
		Auth:     getEnv("AUTH_SERVICE_URL", "http://localhost:8081"),
		Catalog:  getEnv("CATALOG_SERVICE_URL", "http://localhost:8082"),
		Order:    getEnv("ORDER_SERVICE_URL", "http://localhost:8083"),
		Cart:     getEnv("CART_SERVICE_URL", "http://localhost:8084"),
		Payment:  getEnv("PAYMENT_SERVICE_URL", "http://localhost:8085"),
		Shipping: getEnv("SHIPPING_SERVICE_URL", "http://localhost:8086"),
	})

	log.Printf("public-api-gateway listening on :%s", port)
	if err := http.ListenAndServe(":"+port, router); err != nil {
		log.Fatalf("public-api-gateway failed: %v", err)
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
