FROM golang:1.22-alpine AS builder
WORKDIR /app
COPY go.mod ./
COPY pkg ./pkg
COPY services/order-service ./services/order-service
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/order-service ./services/order-service/cmd/api

FROM alpine:3.20
RUN adduser -D -g '' appuser
USER appuser
COPY --from=builder /bin/order-service /bin/order-service
EXPOSE 8083
ENTRYPOINT ["/bin/order-service"]
