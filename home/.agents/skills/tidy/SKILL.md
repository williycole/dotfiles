---
name: tidy
description: Find and clean up leftovers agents scatter around the machine — loose scripts and logs in ~ or ~/Repos, orphaned jj workspaces and git worktrees, repro clones, repo tmp/ dirs, Playwright traces, old session data. Use for "/tidy", "clean up my home dir", "what junk do I have", "clean up workspaces", or when ~/Repos or a repo's tmp/ has grown. Reports first, moves to Trash only what Cole approves. Never deletes outright.
---

# Tidy

Survey, classify, report, then trash only what Cole approves. Nothing is removed before he answers.

## 1. Survey these places

Use `/bin/ls` (plain `ls` is aliased to eza here). `date` and `stat` on PATH are GNU coreutils: use `/usr/bin/stat -f %Sm -t %F` for a date, or a short `python3 -I` script for age and size of many items (a dir's age = its newest file, not the dir's own mtime).

| Place | What piles up |
|---|---|
| `~` top level | loose `*.sh`, `*.log`, `*.md`, `*.json`, dirs no tool owns. Dotdirs of installed tools (`.cargo`, `.mix`, `.claude*`, `.config`…) are NOT junk — skip them. |
| `~/Repos` top level | loose files (logs, scripts), `*-repro` clones, `*-ws-*` and `*-<branch>` checkouts, empty dirs |
| each repo's `tmp/` | walk screenshots, audits, test output, `dev-server.log` |
| each repo's `.playwright-cli/` | traces |
| `~/Downloads`, `~/Desktop` | recordings, exports an agent asked for |
| `~/.claude-work/projects`, `~/.claude-personal/projects` | old session transcripts (report size only; never trash — Claude Code prunes these via `cleanupPeriodDays`) |
| `~/.plannotator`, `~/.playwright-mcp` | report size only |

## 2. Classify each item

Check before labeling. Pick one:

- **active** — modified in the last 24h, OR a running process has it open (`lsof +D <dir> 2>/dev/null | head`), OR a Herdr pane/agent sits in it. Never offer these.
- **has work** — checkout with uncommitted or unpushed changes. jj: `jj -R <dir> log -r 'mutable() & ~empty()' --no-graph -T 'change_id.short() ++ " " ++ description.first_line() ++ "\n"'`. git: `git -C <dir> status --porcelain` and `git -C <dir> log @{u}..` (or `--branches --not --remotes`). Show what would be lost; Cole decides.
- **orphan** — a dir with `.jj/` that its main repo's `jj workspace list` no longer names, or a git worktree `git worktree list` marks prunable. Safe once checked for work.
- **stale** — finished output older than 7 days (walk screenshots, audits, logs, repro clones, traces) that nothing links to. Check both:
  - the repo's docs: `rg --fixed-strings 'tmp/<name>' openspec AGENTS.md .claude docs`
  - Inbox threads, which link screenshots by path and break if the file goes: `rg -o 'tmp/[^/"\)\s]+' ~/.plannotator`
  Linked = keep. On the first run, about 85% of old `tmp/` by size was linked.
- **keep** — real repos, tool config, anything Cole made himself, anything unsure.

Unsure = keep, and say why in the report.

Loose scripts: read them before offering. One that's still useful gets a home (the repo's `scripts/` or `justfile`, or dotfiles) instead of the Trash.

A jj checkout's commits live in the main repo's store. Removing the checkout dir after `jj workspace forget` loses only files never snapshotted, so report its commits as kept.

## 3. Report

One table, biggest first: path, size, age, class, one-line reason. Total reclaimable at the bottom. Then ask once (Inbox `:::question` if available, else chat): trash all stale + orphan / pick from list / nothing.

## 4. Clean what was approved

- **Trash, never `rm`.** `trash <path>` (macOS built-in `/usr/bin/trash`). Cole empties the Trash himself.
- **jj workspace:** from the main repo, `jj workspace forget <name>`, then `trash <dir>`. Never run mutating git in a jj repo.
- **git worktree:** `git -C <main repo> worktree remove <dir>` (fails if dirty — that's the point; never `--force` without his yes), then `git worktree prune`.
- **repo `tmp/` contents:** trash the approved subdirs, leave `tmp/` itself.
- Never touch: `.ssh`, `.gnupg`, `.secrets`, `.claude.json*`, credential stores, `Library/`, dotfiles symlinks, `deps/`, `_build/`, `node_modules/` (rebuildable but slow; offer separately only if Cole asks about disk space).

End with: what was trashed, space freed, what was kept and why.
