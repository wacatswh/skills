---
detect: go.mod
requires:
  go: https://go.dev/doc/install
  golangci-lint: brew install golangci-lint (or https://golangci-lint.run/welcome/install/)
---
# PR Checklist

- [ ] unit test: `go test ./...`
- [ ] lint: `golangci-lint run`
