FROM golang:1.22-alpine AS builder
WORKDIR /app
COPY go.mod ./
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/public-api-gateway ./cmd/api

FROM alpine:3.20
RUN adduser -D -g '' appuser
USER appuser
COPY --from=builder /bin/public-api-gateway /bin/public-api-gateway
EXPOSE 8080
ENTRYPOINT ["/bin/public-api-gateway"]
