# AI Tools Directory - Go

.PHONY: dev build run migrate seed clean

# Development with hot reload (requires air: go install github.com/air-verse/air@latest)
dev:
	air -c .air.toml || go run cmd/server/main.go

# Build binary
build:
	go build -o bin/server cmd/server/main.go

# Run production binary
run: build
	./bin/server

# Download dependencies
deps:
	go mod tidy

# Clean build artifacts
clean:
	rm -rf bin/
