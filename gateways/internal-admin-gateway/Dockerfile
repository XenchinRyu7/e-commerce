FROM golang:1.22-alpine AS builder
WORKDIR /app
COPY go.mod ./
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/internal-admin-gateway ./cmd/api

FROM alpine:3.20
RUN adduser -D -g '' appuser
USER appuser
COPY --from=builder /bin/internal-admin-gateway /bin/internal-admin-gateway
EXPOSE 8090
ENTRYPOINT ["/bin/internal-admin-gateway"]
