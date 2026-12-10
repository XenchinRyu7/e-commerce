package main

import (
	"log"
	"net/http"
	"os"

	httpdelivery "cart-service/internal/delivery/http"
	"cart-service/internal/repository"
	"cart-service/internal/usecase"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8084"
	}

	repo := repository.NewMemoryCartRepository()
	uc := usecase.NewCartUsecase(repo)
	handler := httpdelivery.NewCartHandler(uc)

	mux := http.NewServeMux()
	handler.RegisterRoutes(mux)

	log.Printf("cart-service listening on :%s", port)
	if err := http.ListenAndServe(":"+port, mux); err != nil {
		log.Fatalf("cart-service failed: %v", err)
	}
}
