# This machine's Herdr setup (pair-programming "PDE")

Layout `pde` (layouts/pde.json) is the daily driver: a copy of stefanoginella/herdr-powertools
(mods copied into mods/, user-owned, edited in place) plus our own mods. `main` is untouched;
cmd-shift-l switches. Theme `themes/kanagawa-wave.json` and font JetBrainsMono Nerd Font are set
in settings.json (matches Ghostty).

Shape: each tab = Neovim pane (left) + agent chat pane (Claude Code or pi, right). The right
"flip slot" (mod `flip`, view from the layout: panel hidden = Chat) swaps Chat / Files / Git /
Diff / Search by zooming Neovim and showing the `panel` stack. git-diff lives in that stack.

Our mods: `flip`, `leader` (ctrl+space which-key popup; key table GROUPS in main.js), `goto`
(cmd-g / leader g: agents and terminals by space), `nav` (ctrl+hjkl Neovim<->pane, 0px block),
`session-clock` (status bar), `gcal` (ctrl-cmd-c opens Google Calendar in a Chrome app window).
`mods/git-panel` + `mods/git-diff` refuse git writes in jj repos (git-guard.js). `spaces-sidebar`
shows jj bookmark/status (jj.js).

Outside this folder (dotfiles repo ~/Repos/personal/dotfiles, jj; per-file symlinks):
- nvim `lua/follow.lua`: follow mode (agent edits open as buffers), turn diff (mini.diff source),
  send-to-chat; keys in `lua/config/keymaps.lua` (<leader>aF, <leader>ba, <leader>gT) and
  `lua/plugins/my-overrides.lua` (sidekick <leader>at/af/av -> chat pane in Herdr desktop only).
- nvim `lua/plugins/smart-splits-herdr-app.lua`: desktop backend for ctrl+hjkl.
- `~/.local/bin/nvim-follow`: called by Claude hooks (~/.claude/settings.json PostToolUse
  Edit|Write + UserPromptSubmit `--turn` + Bash PreToolUse `--mark` / PostToolUse `--bash`, which
  follows repo files changed by shell commands) and pi `~/.pi/agent/extensions/nvim-follow.ts`.
  An agent tab with no Neovim gets one opened on the agent's left at its first edit; buffers with
  changes show the mini.diff overlay automatically (Cursor-style, red/green tints set in follow.lua).
  Baseline = snapshot taken at a prompt only when none exists (<8h old); changes pile up across
  prompts until `<leader>aA` (accept all, `nvim-follow --accept`). Herdr `ctrl-cmd-d` (mod
  `nvim-diff`, leader `D`) toggles the inline diff in every Neovim (`nvim-follow --inline`).
  Neovims started before a follow.lua change keep the old module until restarted.
  `<leader>gv` toggles inline ↔ side-by-side (baseline in a read-only diff split on the left); also leader `v` (shown only while Neovim is focused; rows with a 4th `when(f)` element are conditional).
  Each new prompt (`--turn`, every time, even when the baseline is kept) calls follow.lua
  `new_turn(root)`: buffers follow opened in earlier rounds close (not unsaved or on-screen
  ones), only in Neovims working in that repo (desktop: the agent's tab, `to_neovims`).
  Auto-opened Neovim goes ABOVE the agent at ~75/25 (grown by pane.resize until 3/4 of rows).
- Files live ONLY in the left sidebar: stack `sidebar-body` = `sidebar-lists` (Spaces + Agents)
  or `sidebar-files` (file-explorer, props {side:"left"}); `flip.files` (tab bar Files button,
  ctrl-cmd-2, leader f) toggles it. The right `panel-body` stack has changes/search/diff only.
  (No tab strip: a stack `"header": "tabs"` string is rejected by 0.1.18; it wants a Header struct.)
- The Files tree follows Neovim's current file: follow.lua writes it on BufEnter to
  `~/.cache/nvim-follow/current-<terminal>`; file-explorer watches that folder
  (`followNeovim`), expands to the file and puts the cursor on it without taking the keyboard.
- In the desktop app an agent's edits reach only the Neovims in the agent's own tab
  (nvim-follow `tab_neovims`, sockets `<terminal>.sock`); elsewhere every Neovim whose cwd holds
  the file follows.
  `--bash` follows only files `git status` lists (gitignored test scratch like tmp/ is skipped).
- Splits default 50/50 (pde.json main/panel weights); flip `settle()` re-evens columns (one
  share per shown pane + one for the panel) whenever the pane count changes.
- Per tab: flip remembers each tab's view (shared `flip.views`); the git-diff slot keeps each
  tab's diff (repo, source, file, row) in its localStorage `tabs` and reloads it on tab switch;
  a tab with no diff gets its own repo's uncommitted changes (git-diff's feed). Diff keys:
  j/k scroll, ctrl-d/ctrl-u half page, gg/G, J/K and ↑/↓ files (git-diff/keys.js).
- Files keys (file-explorer/treekeys.js): j/k/↑/↓ move, l/→ expand or open in Neovim, Enter,
  h/← collapse or parent, gg/G, Esc back. Files and Search keep per-tab state in memory (lost
  on mod reload or app restart). `nav` binds ctrl+h/j/k/l inside the panel mods' own key
  contexts (focused() still names Neovim while a panel has the keyboard); git-panel and
  project-search are focusable so ctrl+l can enter them.
- Neovim is the editor: in a tab with Neovim, file-explorer, go-to-file, project-search, git-diff
  ("O") and editor-links open files there (each mod's `neovim.js` -> `nvim-follow --edit
  <terminal>`; Neovim's socket is named after its HC_TERMINAL_ID). Without Neovim (or an old
  Neovim with a pid-named socket) they fall back to the built-in file-editor.
- pi `~/.pi/agent/extensions/herdr-app-status.ts`: OSC 7501 status for the desktop app only;
  the Herdr TUI keeps its own pi integration.

Popups (redesign step 1, 2026-12-01; plan in Inbox thread "PDE redesign: popups"): mod `popup` (0px
block in pde.json) takes `popup.review|git|files|search|changed` (leader a, G, f, /, O) and shows a
terminal from `pde open` (dotfiles ~/.local/bin/pde) in a 96% dialog with mod `popup-bar`. Hiding
(same key, ✕, click beside) keeps the program; q in it ends it. Review = Plannotator's own launcher
run with the stand-in ~/.local/lib/pde/herdr-app (skips its fixed-size terminal.peek) + a
`refresh-<agent>` helper pressing r when Plannotator says the diff changed (not while a note box is
open). Git = jjui in jj repos, lazygit in git. Files = yazi --chooser-file, Search = rg + fzf; both
open the pick in the tab's Neovim. New mods: write mod.json FIRST, or Herdr adds the mod to the
layout's root row as a 320px panel.

Plannotator (leader `A`, mods/leader/main.js): `a` runs `plannotator-tui hc review
--terminal <tab's agent>` (plannotator-tui >= 0.11, keyboard code review in a split; it reviews the
agent terminal's repo, notes go to that agent). `A` runs browser `plannotator review --gate --json
<agent's folder>` inside a background `hc run --bg` terminal (no 10-minute exec cap) and `hc send`s
the message (notes, or "Code review: approved.") to the agent; dismissed sends nothing.
Leader `r`/`R` stay rename tab/space.

Saved in the dotfiles repo (~/Repos/personal/dotfiles, jj) as COPIES, not links: Herdr's live
reload doesn't see edits made through a symlink (tested: file and folder links both go unnoticed),
so the user-owned files (layouts/pde.json, keys.json, settings.json, themes/kanagawa-wave.json,
this file, every mod not in installed.json) live in `copy/home/.config/herdr-app/`. Edit here as
usual, then save back with `just adopt path=.config/herdr-app/mods/<name>` (folders work; *.d.ts
skipped) or the file's path; `just status` lists files that differ. `just copy` only overwrites
a live file when the repo copy is newer. ~/.claude/settings.json (nvim-follow hooks) is in
`copy/home/.claude/` for the same reason (Claude Code rewrites it).

AeroSpace owns cmd-b, cmd-m, cmd-q, cmd-left/right and cmd-shift-alt-arrows: never bind those here.
The Herdr TUI (~/.config/herdr) is separate and must stay untouched.
