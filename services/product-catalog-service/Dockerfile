FROM golang:1.22-alpine AS builder
WORKDIR /app
COPY go.mod ./
COPY pkg ./pkg
COPY services/product-catalog-service ./services/product-catalog-service
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/product-catalog-service ./services/product-catalog-service/cmd/api

FROM alpine:3.20
RUN adduser -D -g '' appuser
USER appuser
COPY --from=builder /bin/product-catalog-service /bin/product-catalog-service
EXPOSE 8082
ENTRYPOINT ["/bin/product-catalog-service"]
