.PHONY: up down test-all k8s-apply

K8S_NAMESPACE ?= default

up:
	docker compose up --build

down:
	docker compose down -v

test-all:
	cd services/auth-service && go vet ./... && go test ./...
	cd services/product-catalog-service && go vet ./... && go test ./...
	cd services/order-service && go vet ./... && go test ./...
	cd gateways/public-api-gateway && go vet ./... && go test ./...
	cd gateways/internal-admin-gateway && go vet ./... && go test ./...

k8s-apply:
	kubectl apply -n $(K8S_NAMESPACE) -f deploy/k8s/
	kubectl apply -n $(K8S_NAMESPACE) -f services/auth-service/k8s/
	kubectl apply -n $(K8S_NAMESPACE) -f services/product-catalog-service/k8s/
	kubectl apply -n $(K8S_NAMESPACE) -f services/order-service/k8s/
	kubectl apply -n $(K8S_NAMESPACE) -f gateways/public-api-gateway/k8s/
	kubectl apply -n $(K8S_NAMESPACE) -f gateways/internal-admin-gateway/k8s/
	kubectl apply -n $(K8S_NAMESPACE) -f frontend/storefront/k8s/
