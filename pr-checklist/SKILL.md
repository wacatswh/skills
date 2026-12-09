---
name: pr-checklist
description: Gate a finished change before a PR by running the repo's checklist.md (or a given path), fixing failures within capped tries, and showing a pass/fail board. Drafts checklist.md for a repo without one. Use when implementation is done and the work is about to become a draft or ready PR, or the user says "run the PR checklist" or "ready to raise PR". Arguments: max tries per gate (a number, default 3) and an optional checklist path.
---

# PR checklist

Each checklist line is a **gate**: a command that must exit clean before the PR. Every gate gets a fresh run, root-cause fixes, and a status on the **board**.

## The board

The board is the single view of progress, kept current through the whole run.

- **Live board.** When the `pr_checklist` tool is available, call it on every status change, sending the whole board each time.
- **Board last.** Once the gates are loaded, every reply ends with the board as text, after any recommendation or question:

  ```
  PR Checklist
  -------------------
  [✅] unit test           tries: 2/3
  [❌] static analysis     tries: 3/3  — mypy: 4 errors in api/handlers.py
  [⚠️] e2e tests           tries: 0/3  — no command found
  [⬜] lint                tries: 0/3  — golangci-lint not installed
  ```
  `N/M passed`

Statuses: ✅ `pass` · ❌ `fail`, out of tries · ⚠️ `warn`, no command could be resolved · ⬜ `unavailable`, its program is not installed.

## Steps

### 1. Load the checklist

A path argument is the checklist. Otherwise it is `checklist.md` at the repo root; when that is missing, **draft** one:

- **A template matches.** Each file in [templates/](templates/) names in its frontmatter `detect` the file that marks its language (`go.mod` for [go.md](templates/go.md)). The draft is the matching template's body, frontmatter left out.
- **No template matches.** Draft the gates from the commands the repo already runs: CI workflows in `.github/workflows/`, `Makefile` targets, `package.json` scripts, `pyproject.toml`, `Cargo.toml`. Each gate is a `- [ ] name: \`command\`` line, under a `# PR Checklist` heading.

Show the user the draft and where it came from, and ask whether the checklist is **shared** or **personal**:

- **Shared:** the team runs the same gates. Write `checklist.md` for the user to commit with their change.
- **Personal:** only this user runs it. Write `checklist.md` and add the line `/checklist.md` to `.git/info/exclude`, so git ignores it on this machine alone and the repo's `.gitignore` stays as it is.

Write it once the user agrees, with any changes they ask for. A repo with nothing to draft from: ask the user for its gates.

The board's title is the file's first `#` heading, or `PR Checklist`. Each `- [ ]` or `- [x]` line is one gate, its tick ignored. The file stays as written while gates run.

**Done when:** `checklist.md` exists with the user's agreement, and every gate is on the board as `pending`.

### 2. Resolve each gate's command

A command in backticks on the line is used exactly. Otherwise use the repo's command for that gate from the sources in step 1, or the matching template's line. A gate with no confident command is `warn`.

A gate whose program is not installed (`command -v <program>` fails) is `unavailable`, its `note` the install hint from the template's `requires`. It never runs and uses no tries.

**Done when:** every gate has a stated command, or is `warn` or `unavailable`.

### 3. Run the gates

Max tries is the numeric argument, else 3. A try is one run of a gate's command. In file order, for each gate:

1. Set it `running` and increment `tries`.
2. Run the command. Exit 0 with no failures in the output is `pass`.
3. On failure, fix the root cause in the product code and return to 1 while tries remain; out of tries, it is `fail` with a one-line `note` naming the cause.

Each gate keeps its full strength: suppressions (`//nolint`, `eslint-disable`, `# noqa`, `@ts-ignore`), skipped or deleted tests, and loosened linter or CI config each need the user's explicit approval.

After the last gate, re-run once each `pass` gate whose code changed after it passed. That run is a try, and a regression is `fail`.

**Done when:** every gate is `pass`, `fail`, `warn` or `unavailable`, and every `pass` holds against the final code.

### 4. Report and hand off

Recommend a **ready PR** when every gate passed, else a **draft PR** listing the open gates, and ask which the user wants; then close the reply with the final board. Pushing and opening the PR wait for their yes.
