# Multi-stage build for minimal Kubernetes container
FROM golang:1.22-alpine AS builder
WORKDIR /app
COPY go.mod ./
COPY pkg ./pkg
COPY services/auth-service ./services/auth-service
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/auth-service ./services/auth-service/cmd/api

FROM alpine:3.20
RUN adduser -D -g '' appuser
USER appuser
COPY --from=builder /bin/auth-service /bin/auth-service
EXPOSE 8081
ENTRYPOINT ["/bin/auth-service"]
