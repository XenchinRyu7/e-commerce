.PHONY: up down build-all test-all k8s-apply

up:
	docker compose up --build

down:
	docker compose down -v

test-all:
	cd services/auth-service && go test ./...
	cd services/product-catalog-service && go test ./...
	cd services/order-service && go test ./...
	cd services/public-api-gateway && go test ./...
	cd services/internal-admin-gateway && go test ./...

k8s-apply:
	kubectl apply -f deploy/k8s/00-namespace.yaml
	kubectl apply -f deploy/k8s/
