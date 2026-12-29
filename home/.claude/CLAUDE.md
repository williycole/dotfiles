# Global rules

## Version control: detect jj vs git before ANY VCS operation
Before running a version-control command, check what manages the repo:

- If a `.jj/` directory exists (repo root or an ancestor), it's a **Jujutsu** repo —
  usually colocated with git. Use `jj` for all history ops (commit, rebase, bookmark,
  push, undo). Do **not** run mutating `git` commands (`git commit/rebase/reset/
  checkout/merge`): jj owns the git backend, so stray git writes fork history and
  leave detached-HEAD messes that need manual `jj rebase` recovery.
- Else if `.git/` exists, use `git`.
- Never mix the two within one repo in a single operation. When unsure which is in
  use, ask before touching history.

Read-only inspection (`git status`, `git log`) is harmless in either, but prefer the
matching tool's own commands (`jj status`, `jj log`). Note `jj log` shows only recent
mutable commits + context by default (revset `present(@) | ancestors(immutable_heads().., 2) | trunk()`);
`jj log -r ::` shows full history. A short `jj log` is normal, not a broken/small repo.

## Reply formatting: use the markdown the terminal colors
Claude Code only syntax-colors code fences and diffs; plain prose is one flat color.
Inline code, bold, headers, links and bullets pick up theme tokens, so format every
reply this way, consistently, at every length:

- Every identifier, file path, command, flag, module, function, setting key in `backticks`.
- **Bold** the lead-in words of each bullet and paragraph.
- Bullets for anything parallel; a short `##` header on replies longer than a few paragraphs.
- Links as bare URLs.

This overrides any "keep code out of prose / one identifier per sentence" house style.
Token cost is negligible. Terse wording rules (caveman) still apply to the words;
formatting is additive.

## Code review in Herdr desktop
When `$HC_TERMINAL_ID` is set (you run inside Herdr desktop), or `$PDE_HOST` is `tui` (the Herdr
TUI's pde session, from `herdr-pde`), and you want the person to review
or approve your code changes, don't ask in chat. From the repo, run `pde request` with the Bash
tool in the background (`run_in_background: true`), say you've asked for a review, and end your
turn. It opens the review popup in your tab. When it finishes, read its output: that is the
person's answer, either `Code review: approved (…)` or their review notes. Act on it as their reply.

## Where throwaway files go
Never leave loose files or dirs in `~` or `~/Repos`.
- **Scratch** (one-off scripts, logs, repro output): the session scratchpad. If Cole needs it after
  the session, the repo's `tmp/<topic>/` instead.
- **Parallel checkouts:** `~/Repos/<repo>-ws-<topic>` (jj workspace or git worktree). Remove it
  (`jj workspace forget` / `git worktree remove`, then `trash` the dir) once its work lands.
- **Repro clones:** in the scratchpad, not `~/Repos`.
- Anything you leave behind on purpose: name the path in your final reply. `/tidy` sweeps the rest.
