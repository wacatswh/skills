# skills

Agent skills for [Claude Code](https://claude.com/claude-code).

## pr-checklist

Runs a repo's PR checklist (`pr-checklist.md`, `pre-merge-checklist.md`, `raise_pr_checklist.md`, or a path you give) before you raise a PR. Each gate (lint, unit tests, static analysis, …) is run, failures are fixed at the root cause within a capped number of tries, and the result ends the reply as a board:

```
PR Checklist
-------------------
[✅] lint check          tries: 2/3
[✅] unit test           tries: 3/3
[❌] static analysis     tries: 3/3  — go vet: Sprintf %s with int
2/3 passed
```

All green → it suggests a ready PR; anything red → a draft PR. It never pushes or opens a PR without asking.

### Install

```bash
git clone https://github.com/<you>/skills.git
ln -s "$PWD/skills/pr-checklist" ~/.claude/skills/pr-checklist
```

### Use

```
/pr-checklist            # default 3 tries per gate
/pr-checklist 5          # 5 tries per gate
/pr-checklist docs/qa.md # a specific checklist file
```

Commands in backticks on a checklist line are run exactly; otherwise the skill uses what CI runs. Example checklist:

```markdown
# PR Checklist
- [ ] lint check: `test -z "$(gofmt -l .)"`
- [ ] unit test: `go test ./...`
- [ ] static analysis: `go vet ./... && staticcheck ./...`
```
