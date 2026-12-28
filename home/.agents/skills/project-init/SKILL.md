---
name: project-init
description: Set up Cole's standard agentic project layout in a repo, new or existing — OpenSpec (specs/changes/ideas), wayfinder maps (openspec/wayfinder/<effort>/map.md + issues/ + research/), the issue-tracker doc, and a generic AGENTS.md with CLAUDE.md pointing to it. Adds only what is missing; never overwrites. Use for "init a project", "new project", "set up openspec here", "set up wayfinder here", "make this repo match my standard layout", or before running /wayfinder in a repo that has no openspec/wayfinder/.
license: MIT
metadata:
  author: local
  version: "2.0"
---

# project-init

Lays down Cole's standard layout from this skill's own `templates/`. Copies canonical files;
never improvises structure. The layout itself is documented in
`templates/openspec/README.md` (copied into the repo) and `templates/docs/agents/issue-tracker.md`
(where wayfinder and other tracker-writing skills put things).

```bash
TPL=~/.agents/skills/project-init/templates
```

## 1. Ask (defaults in brackets)

- **Target dir** [current repo root]
- **Project name** [the dir name] → `{{PROJECT_NAME}}`
- **New repo only:** test command [blank keeps the `# TODO`], forge (`github`/`gitlab`/`none`), init git? [no]

## 2. Copy only what is missing

For each path below, copy it from `$TPL` only if `$TARGET` lacks it. Never overwrite, never merge
into an existing file:

```
AGENTS.md  CLAUDE.md  .claude/ (from dot-claude/)
openspec/config.yaml  openspec/README.md
openspec/specs/  openspec/changes/archive/  openspec/ideas/  openspec/wayfinder/archive/
docs/agents/issue-tracker.md
```

Then replace `{{PROJECT_NAME}}` in the files you copied. If a test command was given, fill the
`## Stack` TODO in `AGENTS.md`.

## 3. Bring an existing repo in line (report first, then fix on a yes)

List each drift and fix only what the person approves:

- `openspec/backlog/` → move to `openspec/ideas/` (history-preserving move: `jj`/`git mv`).
- A wayfinder map outside `openspec/wayfinder/<effort>/` (e.g. `.scratch/`, a top-level folder) →
  move it there; tickets into `issues/NN-<slug>.md`, findings into `research/`.
- Tickets with YAML frontmatter → the `Type:` / `Status:` / `Blocked by:` line format in
  `docs/agents/issue-tracker.md`.
- An existing `AGENTS.md` / `openspec/README.md` that doesn't mention `ideas/` or `wayfinder/` →
  propose the lines to add; don't rewrite the file.

## 4. Commit

Check for `.jj/` first (use `jj` if present, else `git`). Commit only the files this skill touched,
locally. Never push without the exact words "push this".

## 5. Hand off

Say what was added, what drift was fixed, and what was left. Next steps:
`/backlog` to park an idea, `/wayfinder` to chart a big effort, `/opsx:explore` or `/opsx:propose`
for one change.
