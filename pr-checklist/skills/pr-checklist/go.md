# Go gate commands

Use these for gates whose checklist line has no command, in a repo with `go.mod`:

| Gate | Command |
|---|---|
| lint | `golangci-lint run` when `.golangci.yml` exists, else `test -z "$(gofmt -l .)"` |
| unit test | `go test ./...` |
| static analysis | `go vet ./...`, plus `&& staticcheck ./...` when `staticcheck` is on PATH |

`gofmt -l` exits 0 even when files need formatting: the gate is its output being empty, hence the `test -z` wrapper.

`go test` runs a subset of vet checks before testing, so a vet-class error (e.g. a bad `Sprintf` verb) can fail the unit-test gate with `[build failed]`. Fix it there; it counts as a unit-test try.
