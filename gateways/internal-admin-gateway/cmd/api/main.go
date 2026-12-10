package main

import (
	"log"
	"net/http"
	"os"

	"internal-admin-gateway/internal/proxy"
)

func main() {
	port := getEnv("PORT", "8090")
	secret := getEnv("INTERNAL_JWT_SECRET", "dev-internal-secret-change-me")

	router := proxy.NewRouter(secret, proxy.Upstreams{
		IAM:           getEnv("IAM_SERVICE_URL", "http://localhost:8087"),
		Auth:          getEnv("AUTH_SERVICE_URL", "http://localhost:8081"),
		Catalog:       getEnv("CATALOG_SERVICE_URL", "http://localhost:8082"),
		Order:         getEnv("ORDER_SERVICE_URL", "http://localhost:8083"),
		Cart:          getEnv("CART_SERVICE_URL", "http://localhost:8084"),
		Payment:       getEnv("PAYMENT_SERVICE_URL", "http://localhost:8085"),
		Shipping:      getEnv("SHIPPING_SERVICE_URL", "http://localhost:8086"),
		PublicGateway: getEnv("PUBLIC_GATEWAY_URL", "http://localhost:8080"),
	})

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
