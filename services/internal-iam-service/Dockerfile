FROM golang:1.22-alpine AS builder
WORKDIR /app
COPY go.mod ./
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/internal-iam-service ./cmd/api

FROM alpine:3.20
RUN adduser -D -g '' appuser
USER appuser
COPY --from=builder /bin/internal-iam-service /bin/internal-iam-service
EXPOSE 8087
ENTRYPOINT ["/bin/internal-iam-service"]
