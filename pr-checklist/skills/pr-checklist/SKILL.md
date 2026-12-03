---
name: pr-checklist
description: Gate a finished change before a PR by running the repo's checklist file (pr-checklist.md, pre-merge-checklist.md, raise_pr_checklist.md, or a given path), fixing failures within capped retries, and showing a ✅/❌ board with try counts. Use when implementation is done and the work is about to become a draft or ready PR, or when the user says "run the PR checklist" or "ready to raise PR". Arguments: max tries per gate (a number, default 3) and an optional checklist path.
---

# PR checklist

Each checklist line is a **gate**. Every gate gets a fresh run, root-cause fixes, and a status on the **board**.

## The board

The board is the single view of progress, kept current through the whole run.

- **Live board.** When a `pr_checklist` tool is available (the `pr-checklist` Claude Code plugin provides one), it pins the board above the prompt with a spinner on the running gate. Each call sends the whole board: `title`, and per gate `name`, `status` (`pending` | `running` | `pass` | `fail` | `warn`), `tries`, `maxTries`, and an optional one-line `note`. Call it on every status change.
- **Board last.** Once the gates are loaded, every reply ends with the board as text, after any recommendation or question, so the user reads the result without scrolling, live board or not:

  ```
  PR Checklist
  -------------------
  [✅] lint check          tries: 1/3
  [✅] unit test           tries: 2/3
  [❌] static analysis     tries: 3/3  — mypy: 4 errors in api/handlers.py
  [⚠️] e2e tests           tries: 0/3  — no command found
  ```
  `N/M passed`

✅ `pass` · ❌ `fail`, out of tries · ⚠️ `warn`, needs a human because no command could be resolved.

## Steps

### 1. Load the checklist

A path argument is the checklist. Otherwise search tracked files, case-insensitive, with `-`, `_` and spaces treated alike:

```bash
git ls-files | grep -iE '(^|/)(raise[-_ ]?)?(pr|pre[-_ ]?merge|merge|release)[-_ ]?checklist\.md$'
```

- **One match:** use it, and name it in your first line.
- **Several:** ask the user which, listing repo-root files first.
- **None:** ask the user for the path, and offer to create `pre-merge-checklist.md` from the gates CI runs, writing it once they agree.

The board's title is the file's first `#` heading, or `PR Checklist`. Each `- [ ]` or `- [x]` line is one gate, its tick ignored. The file is a template and stays unedited.

**Done when:** every gate is named and on the board as `pending`.

### 2. Resolve each gate's command

A command in backticks on the line is used exactly. Otherwise use the command CI runs (`.github/workflows/`, `Makefile`, `package.json`, `pyproject.toml`, `Cargo.toml`). In a Go repo, read [go.md](go.md). A gate with no confident command is `warn`.

**Done when:** every gate has a stated command or is `warn`.

### 3. Run the gates

Max tries is the numeric argument, else 3. A try is one run of a gate's command. In file order, for each gate:

1. Set it `running` and increment `tries`.
2. Run the command. Exit 0 with no failures in the output is `pass`.
3. On failure, fix the root cause in the product code and return to 1 while tries remain; out of tries, it is `fail` with a one-line `note` naming the cause.

The gate stays intact: suppressions (`//nolint`, `eslint-disable`, `# noqa`, `@ts-ignore`), skipped or deleted tests, and loosened linter or CI config each need the user's explicit approval.

After the last gate, re-run once each `pass` gate whose code changed after it passed. That run is a try, and a regression is `fail`.

**Done when:** every gate is `pass`, `fail` or `warn`, and every `pass` holds against the final code.

### 4. Report and hand off

Recommend a **ready PR** when every gate passed, else a **draft PR** listing the open gates, and ask which the user wants; then close the reply with the final board. Pushing and opening the PR wait for their yes.
