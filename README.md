<p align="center"><img src="assets/banner.svg" alt="skills: a PR checklist board runs unit test, lint and mod tidy, retries the failing lint, and ends ready for PR" width="100%"></p>

# skills

Agent skills that do the boring bits so you don't have to. 🧹

```bash
claude plugin marketplace add wacatswh/skills
claude plugin install pr-checklist@skills
```

## pr-checklist

Never raise a PR with broken lint again. Before anything gets raised, it runs every gate in `checklist.md`, fixes what breaks at the root cause (no `//nolint` cheating), and gives up honestly after 3 tries.

```
PR Checklist   DRAFT PR ONLY
✔  unit test  passed         ■ □ □  1/3
✘  lint       failed         ■ ■ ■  3/3
   └ errcheck: unchecked error in main.go
○  vulns      not available  □ □ □  0/3
```

- 🟢 All green → suggests a ready PR. Anything else → draft. It never pushes without asking.
- 📝 No `checklist.md`? It drafts one (from a language template, or from what your CI already runs) and waits for your thumbs up. Share it with the team, or keep it personal and git-ignored on your machine only.
- 🧰 Missing `golangci-lint`? It tells you how to get it, and greys that gate out instead of pretending.
- 📺 In Claude Code the board lives above your prompt, spinner and all.

### Usage

After installing, run `/pr-checklist:pr-checklist` (add `5` for 5 tries, or a path for another checklist).

Other agents: symlink `pr-checklist/` into your skills folder. You get the board as text.

### Teach it a language

Drop a template next to [`go.md`](pr-checklist/templates/go.md): `detect` names the file that marks the language, `requires` lists the tools, and the body is the checklist.

### What's new

Every release is in the [changelog](pr-checklist/CHANGELOG.md).

## Contributing

PRs welcome! 🙌

1. Fork, branch, and make your change (a new template in `pr-checklist/templates/` is a great first PR).
2. Check it: `cd pr-checklist && claude plugin test && claude plugin validate .`
3. Add a changeset so it shows up in the changelog:

   ```bash
   npx changeset   # pick pr-checklist, pick patch/minor, write one line
   ```

   Commit the generated `.changeset/*.md` with your PR. Don't bump versions yourself; that happens on release.

## Releasing

```bash
npx changeset && npm run version   # bump, changelog, sync plugin.json
```

MIT © wacatswh
