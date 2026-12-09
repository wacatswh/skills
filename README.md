# skills

Agent skills, plus a Claude Code plugin that gives one of them a live UI.

## pr-checklist

Runs a repo's PR checklist (`checklist.md` at the repo root, or a path you give) before you raise a PR. A repo without `checklist.md` gets a draft to approve before it is written: from the language template in `skills/pr-checklist/templates/` when one matches (Go: `go.md`, unit tests and `golangci-lint`), else from the commands the repo already runs (CI, `Makefile`, `package.json`, …). Each gate (lint, unit tests, static analysis, …) is run, failures are fixed at the root cause within a capped number of tries, and the reply ends with a board:

```
PR Checklist
-------------------
[✅] lint check          tries: 2/3
[✅] unit test           tries: 3/3
[❌] static analysis     tries: 3/3  — go vet: Sprintf %s with int
2/3 passed
```

All green → it suggests a ready PR; anything red → a draft PR. It never pushes or opens a PR without asking.

### Install in Claude Code (skill + live board)

At the prompt of a Claude Code session:

```
/plugin install pr-checklist --marketplace wacatswh/skills
```

or from a shell:

```bash
claude plugin install pr-checklist --marketplace wacatswh/skills
```

This installs the skill and a live board pinned above the prompt: a spinner on the running gate, colored pass/fail, tries as `■ ■ □`, and a progress bar. When a session starts in a repo a template matches (a Go repo has `go.mod`), the plugin checks the template's prerequisites (`go`, `golangci-lint`) and suggests how to install any that are missing; gates needing a missing program show grey as *not available*. The board is drawn in the terminal, the desktop app, VS Code and the mobile app.

### Install the skill alone (other agents)

`SKILL.md` is a plain agent skill, so any tool that reads `SKILL.md` folders can use it; you get the text board at the end of the reply instead of the live one.

```bash
git clone https://github.com/wacatswh/skills.git
ln -s "$PWD/skills/pr-checklist/skills/pr-checklist" ~/.claude/skills/pr-checklist   # or your tool's skills folder
```

### Use

```
/pr-checklist            # default 3 tries per gate
/pr-checklist 5          # 5 tries per gate
/pr-checklist docs/qa.md # a specific checklist file
```

Add a language by dropping a template next to `go.md`: frontmatter `detect` (the file that marks the language) and `requires` (program: install hint), then the checklist.

Commands in backticks on a checklist line are run exactly; otherwise the skill uses what CI runs. Example checklist:

```markdown
# PR Checklist
- [ ] lint check: `test -z "$(gofmt -l .)"`
- [ ] unit test: `go test ./...`
- [ ] static analysis: `go vet ./... && staticcheck ./...`
```

## License

MIT — see [LICENSE](LICENSE).

## Releasing

Versions are managed with [changesets](https://github.com/changesets/changesets). Each plugin folder is a workspace with its own `package.json` version.

```bash
npm install
npx changeset            # describe a change and pick patch/minor/major
npm run version          # bump versions, write CHANGELOG.md, sync .claude-plugin/plugin.json
```
