FROM golang:1.22-alpine AS builder
WORKDIR /app
COPY go.mod ./
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/payment-service ./cmd/api

FROM alpine:3.20
RUN adduser -D -g '' appuser
USER appuser
COPY --from=builder /bin/payment-service /bin/payment-service
EXPOSE 8085
ENTRYPOINT ["/bin/payment-service"]
