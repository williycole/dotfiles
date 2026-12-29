# This machine's Herdr setup (pair-programming "PDE")

Layout `pde` (layouts/pde.json) is the daily driver: a copy of stefanoginella/herdr-powertools
(mods copied into mods/, user-owned, edited in place) plus our own mods. `main` is untouched;
cmd-shift-l switches. Theme `themes/kanagawa-wave.json` and font JetBrainsMono Nerd Font are set
in settings.json (matches Ghostty).

Shape: each tab = Neovim (the editor) + an agent chat (Claude Code or pi). Mod `view` shows them
one at a time, full size, by default (Herdr's pane zoom; a tab starts that way the first time it
shows). Leader `S` (`view.cycle`) goes side by side > stacked > one at a time: the chat terminal is
parked and kept again right of / below Neovim, since Herdr can't turn a split. Each tab keeps its
own (shared `view.modes`). `view.editor` / `view.chat`: tab bar Editor / Chat, ctrl-cmd-1 (chat),
leader c. Zen (leader Z, `view.zen`) hides the status bar and sidebar (status-row, sidebar) and
shrinks the tab bar to a 30px empty strip (tabs-names draws nothing while shared `view.zen` is
set): hidden outright, macOS's window buttons (root traffic_lights [12,16]) sat on the pane title.
Zen also zooms the focused pane (if nothing is) and runs `pde zen on|off`: macOS full screen
(aerospace macos-native-fullscreen), Do Not Disturb ("Zen on"/"Zen off" Shortcuts), Herdr's sounds
(settings.json) and the TUI's, peon, read-aloud; toast-names drops pop-ups while zen is on.
Shared `view.zen` = { hid, tabs: old px, zoomed } to bring back exactly what was showing. The tab
bar's "N hidden" (tabs-names) counts panes a zoom hides, past the editor/chat pair one at a time
hides; the TUI's tab bar has the same (`pde zoom-mark`).
Everything else is a popup (below): no side panels, no Files sidebar.

Our mods: `view`, `popup` + `popup-bar`, `leader` (ctrl+space which-key popup drawn like Neovim's LazyVim
which-key in Kanagawa colors: one list bottom-right, every shortcut with its keys.json key on the
right; it narrows like which-key (2026-12-22): everyday keys are one press, the rest sit in groups (r +review, n +notes, a +agents, s +spaces, t +tabs, p +panes, w +worktree, o +open, m +spotify, , +settings), backspace back, ctrl+d/u scroll; key table GROUPS in main.js. The TUI's menu (`pde menu`) has the same groups on the same keys. Its
frame:"none" popup is only as big as what it draws, so the root is sized to
`window.viewport_size()` / zoom and the box is placed absolutely in that.), `goto` (cmd-g / leader g: agents and terminals by space), `nav` (ctrl+hjkl Neovim<->pane,
0px block), `session-clock` (status bar), `gcal` (ctrl-cmd-c opens Google Calendar in a Chrome app
window), `nvim-diff` (leader r i / ctrl-cmd-d: red/green on or off in every Neovim). `spaces-sidebar`
shows jj bookmark/status (jj.js). The tab bar (`tabs-names`) shows Editor, Chat, then the Files,
Git, Review and Search popups.

Outside this folder (dotfiles repo ~/Repos/personal/dotfiles, jj; per-file symlinks):
- nvim `lua/pde.lua`, the editor's half: socket `~/.cache/pde/<HC_TERMINAL_ID>.sock` (Herdr reaches
  it through `pde`); `edit(file, line)`; `open_changed()` (<leader>gO, leader r o); "N more changed"
  in lualine; red/green = mini.diff source "changed" against `pde base` (uncommitted work, else the
  last change), inline diff off by default (`toggle_inline` turns it on); `<leader>gv` inline <-> side by side
  (also leader r V while Neovim is focused); send-to-chat (sidekick <leader>at/af/av in
  my-overrides.lua). A Neovim keeps the module it started with: restart it after changes.
- nvim `lua/config/autocmds.lua`: live reload (one fs watcher per loaded file, `:h watch-file`).
- nvim `lua/plugins/smart-splits-herdr-app.lua`: desktop backend for ctrl+hjkl.
- `~/.local/bin/pde`: what Herdr asks of the shell. `open` (popup programs), `changed` / `base`
  (the "changed" rule), `edit` (go-to-file and editor-links `neovim.js` run `pde edit <nvim> -
  FILE LINE`; an unreachable Neovim fails and they fall back to file-editor), `open-changed`,
  `inline`, `refresh`.
- pi `~/.pi/agent/extensions/herdr-app-status.ts`: OSC 7501 status for the desktop app only,
  and its open session by pid (`~/.pi/agent/herdr-pids/<pid>.json`) for agent-resume;
  the Herdr TUI keeps its own pi integration.
- No agent hooks: follow-me (nvim-follow, auto-open, turn snapshots, the Files tree following
  Neovim) was removed in redesign step 3 (2026-12-02); open files update live instead.

Popups (redesign step 1, 2026-12-01; plan in Inbox thread "PDE redesign: popups"): mod `popup` (0px
block in pde.json) takes `popup.review|git|files|search|changed` (leader r a, j, f, /, r o) and shows a
terminal from `pde open` (dotfiles ~/.local/bin/pde) in a 96% dialog with mod `popup-bar`. Hiding
(same key, ✕, click beside) keeps the program; q in it ends it. Review = Plannotator started the way its own
launcher starts it, without the launcher (0.2 s, not 1.1 s; no fixed-size terminal.peek):
`hc run --name annotate-<agent> -- env PLANNOTATOR_TUI_HC_TERMINAL=<agent>
PLANNOTATOR_TUI_DELIVER_AGENT=<claude|pi> PLANNOTATOR_TUI_HC_PID=<agent pid> PLANNOTATOR_TUI_HC_BIN=<hc>
plannotator-tui hc pane review uncommitted|pick DIR` (open FILE; last --pid P --host H --session T).
Without those variables it only offers Copy. The popup shows at once; a `watch-<agent>` helper
(pde watch) finishes leftover sent notes, presses r when the diff changed on disk (not while a
note box is open). Git = jjui in jj repos, lazygit in git. Files = yazi --chooser-file, Search = rg + fzf; both
open the pick in the tab's Neovim. Review doc (leader r d) annotates the markdown file shown in the
tab's Neovim (else the newest changed .md) and Comment on reply (leader r M) the agent's recent
messages (`pde` hands Plannotator the agent's transcript, found via ~/.claude*/sessions/<pid>.json,
or it reads a stale profile). One Plannotator a tab (terminal annotate-<agent>): review, doc and
reply share one popup, each key shows whichever is open, q there ends it. Leader I runs `pde inbox`: the Inbox in its own Chrome
app window at its current address (`plannotator inbox --background`). Also on the tab bar icons, ctrl-cmd-2..5 (files, git, review,
search) and cmd-shift-f (search). New mods: write mod.json FIRST, or Herdr adds the mod to the
layout's root row as a 320px panel.

Plannotator: its TUI handles everything it was built for (what to review, chains of commits via
Space marks in its pick list, viewed files, notes); ours adds the bigger popup, delivery to the
agent, and browser-like rounds: `pde watch` (helper watch-<agent>) refreshes on disk changes and,
once notes are sent ("Sent ✓"), presses F (finish: archives sent notes) and q, so the next review
starts clean (opening also finishes leftover sent notes). The TUI code review has no Approve, so
the popup bar's Send / Approve button (or leader ↩) sends the notes or, with none,
approves: ends the review (hc kill, nothing to lose) and `hc send`s "Code review: approved." in
the background. hc keys / hc send wait until ~3 s after the person's last key in that terminal
(core quiet pause, measured 2.7 s; not settable per call), so keep them off the UI's critical path.
ctrl+h / ctrl+l in the review (mods/nav): Files tree <- diff -> notes column, by its footer
("esc diff" Files, "tab diff" notes) pressing its own f / tab / esc; same quiet-pause lag. No cmd-enter: AeroSpace owns it (launcher
mode). `hc keys` types a capital as lowercase: press E / F as shift+e / shift+f. Its yes/no
questions (the bottom line's "send notes ... before quitting? y send · n quit · esc cancel") show
as a centered dialog: `pde watch` sees the line, `pde ask TERM LINE` writes ~/.cache/pde/ask.json
and opens mods/ask (Neovim's confirm look; the answer is that key pressed in TERM; Esc cancels;
`ask.close` when the line goes away). Herdr ships its own mods/confirm (Confirm / Cancel for Herdr
commands): leave it. Leader `:` (only while the Plannotator popup shows) takes a line number:
`pde goto annotate-<agent> N` walks the review cursor there with j/k by reading the screen (it has
no go-to-line), or the nearest line the diff shows. Browser (bar button, leader r A,
`pde browser`): if a Plannotator browser review is already open on the repo (the agent's own, or an
earlier A; `pde review-url` finds the newest by its server's cwd and port), it opens that one;
else runs `plannotator review --gate` in a background hc terminal and sends its answer to the agent. The popup bar sits on top and is drawn like Plannotator's header (terminal font,
"Label (key)" buttons); keys stay in each program's own footer. Plannotator's wrap default is in
~/.config/plannotator-tui/config.toml (dotfiles copy set). Leader `a` = the Review popup (above);
the browser review's answer (notes, or "Code review: approved.") goes to the agent, dismissed sends
nothing (a background hc terminal, so no 10-minute exec cap). Leader `r`/`R` stay rename tab/space.

Saved in the dotfiles repo (~/Repos/personal/dotfiles, jj) as COPIES, not links: Herdr's live
reload doesn't see edits made through a symlink (tested: file and folder links both go unnoticed),
so the user-owned files (layouts/pde.json, keys.json, settings.json, themes/kanagawa-wave.json,
this file, every mod not in installed.json) live in `copy/home/.config/herdr-app/`. Edit here as
usual, then save back with `just adopt .config/herdr-app/mods/<name>` (folders work; *.d.ts
skipped) or the file's path; `just status` lists files that differ. `just copy` only overwrites
a live file when the repo copy is newer. ~/.claude/settings.json is in
`copy/home/.claude/` for the same reason (Claude Code rewrites it).

AeroSpace owns cmd-b, cmd-m, cmd-q, cmd-left/right and cmd-shift-alt-arrows: never bind those here.
The Herdr TUI (~/.config/herdr) is separate and must stay untouched.

The same setup also runs in the Herdr TUI as a trial (2026-12-11): `herdr-pde` (dotfiles
~/.local/bin) starts its own session `pde` with its own config (~/.config/herdr-pde/config.toml,
a copy of the TUI's plus these keys on ctrl+space) and plugin (~/.config/herdr-pde/plugin: the
popups, the menu, a tab.focused hook). `herdr-pde undo` removes the session and plugin; plain
`herdr` is never touched. `pde` serves both: PDE_HOST=tui (set by herdr-pde) switches it from hc
terminals to Herdr pane ids, and popup programs run in tmux sessions (tmux -L pde) the popup
attaches to, so hiding keeps them. Plannotator delivers through `pde deliver` (its
PLANNOTATOR_TUI_DELIVER_CMD) to `herdr agent prompt`. Neovim's pde.lua is on where `M.on`
(desktop, or PDE_HOST=tui). Any change to pde must keep both hosts working.

ctrl+space menu (mods/leader) keys match the Herdr TUI's prefix keys (~/.config/herdr/config.toml
plus Herdr's defaults): v / - split, x close, z zoom, c new tab, r rename tab, X close tab, 1-9 tab,
h / l tabs, arrows pane, P rename pane, p / n agent, ⌥1-9 agent N, N new space, W rename space,
D close space, G / O new / open worktree, w picker, s settings, e sidebar, y / Y yazi (split /
tab), g +go to (g g anything = goto, also cmd-g and cmd-p; g f file; g / text; g s space picker;
in the TUI ctrl+space g stays Herdr's goto, the menu's g shows the group), ? keys. Moved for that (desktop-only): chat t, view cycle S, git j, inline diff i,
side by side V, open changed o, send / approve ↩. No desktop equivalent: detach, reload config,
edit scrollback (E stays editor), resize mode, theme picker.

`agent-resume` (0px block in pde): after a reboot or core crash, types the resume command into each
recovered terminal (claude --resume <id>, pi --session <file>, nvim). State: data/agent-resume/state.json; log.txt says what each start found pending, what it resumed, and why a resume failed (retried every 10 s for 2 minutes).
A terminal back with a new shell pid = lost; same pid = the person quit, forgotten. Header comment in main.js.

Terminal-text annotations, same keys in both hosts (2026-12-21; in the +notes group since 2026-12-22): select text (Shift+drag in
programs that take the mouse), leader `n b` adds it with a note, `n k` lists, `n B` sends all as one
message to the tab's agent. App: `mods/pointwise-annotate`, a copy of Kandera/herdr-pointwise-annotate
without its right-click menu fork; the leader opens its window with props { add | send } (header
comment). TUI: plugin plannotator/herdr-annotate, whose actions (capture / send-archive / manage)
the menu's +notes runs (`pde menu`, `later` rows; its send needs the agent pane focused). The
two keep separate lists.
