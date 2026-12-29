// Leader: a which-key popup for ctrl+space, mirroring the Herdr TUI prefix
// (~/.config/herdr/config.toml), drawn like Neovim's which-key (LazyVim): one list in the
// bottom-right corner, `key -> icon label`, sorted the way which-key sorts. One keypress runs an
// action and closes it. Like which-key, the list narrows: the everyday keys are one press, the rest
// sit in groups (g +go to, r +review, n +notes, a +agents, s +spaces, t +tabs, p +panes, w +worktree,
// o +open, m +spotify, , +settings) whose key swaps in that group's list (title "⌃␣ » +review");
// backspace goes back; Esc, ctrl+space, a click beside it or any unknown key just closes it;
// ctrl+d / ctrl+u scroll. The TUI's menu (pde menu) has the same groups on the same keys.
// Every Herdr shortcut has a row, with its direct key (from keys.json) on the right. Keys match
// the Herdr TUI's prefix keys (~/.config/herdr/config.toml and its defaults: v split, c new tab,
// 1-9 tab, ⌥1-9 agent, W rename space, G / O new / open worktree...); what only this app has
// sits on the keys left over.
// Bind it in keys.json: "global": { "ctrl-space": "mod.open:leader" }.

import { View, div } from "gpui-kit";
import { v_flex, h_flex, ScrollHandle } from "gpui-base";
import { run, props, closeOverlay, openOverlay, focused, theme, panes, spaces, exec, home, notify, settings, keys, shared } from "herdr";

// The whole key map: { key, label, go(f, key), when?(f), bind?, icon, group, kids? }. `f` is
// focused() captured when the popup opened, so pane/tab actions hit what you were looking at.
// `bind` is the keys.json action whose own key the row shows (⌃⌘2 beside files); `kids` makes a
// group (+spotify) that opens its own list.
const pane = (f) => (f.pane ? { pane: f.pane } : {});
const view = (cmd) => () => run(`view.${cmd}`); // view mod: editor and chat, one at a time or both
const popup = (kind) => () => run(`popup.${kind}`); // popup mod: big centered Review, Git, Files, Search
// Rows with `when` only show when it says so: here, while Neovim has the keyboard.
const inNeovim = (f) => /vim/i.test(panes().find((p) => p.pane === f.pane)?.program?.key ?? "");
// Neovim's diff: inline <-> side by side (nvim/lua/pde.lua, through its socket in ~/.cache/pde).
const splitView = (f) => exec("nvim", ["--server", `${home()}/.cache/pde/${f.terminal}.sock`,
  "--remote-expr", "luaeval('vim.schedule(require(\"pde\").toggle_split) or 1')"]);
const failed = (title) => (e) => notify({ title, body: String(e?.message ?? e), level: "error" });
// Plannotator's popup shows (mods/popup), and its terminal: annotate-<the tab's agent>.
const reviewing = () => Boolean((shared("popup.open") ?? {}).plannotator);
function annotate() {
  const tab = spaces().find((s) => s.active)?.tabs.find((t) => t.active)?.id;
  const agent = panes().find((p) => p.tab === tab && p.terminal && (p.app || p.program?.agent));
  return agent && `annotate-${agent.terminal}`;
}
// Its review cursor to line N (pde goto: it has no "go to line" of its own).
const goLine = (n) => exec(`${home()}/.local/bin/pde`, ["goto", annotate() ?? "-", n])
  .then((r) => r.code ? failed("Go to line")(r.stderr.trim()) : r.stdout.trim() && notify({ title: "Go to line", body: r.stdout.trim() }))
  .catch(failed("Go to line"));
const worktree = (action, size) => (f) =>
  openOverlay({ mod: "worktree", kind: "dialog", ...size, props: { space: f.space, folder: f.cwd ?? undefined, action } });

const mod = (name) => () => run("mod.open", { name });
// The OpenSpec board for the focused repo, in the browser (pde board; the TUI's prefix+shift+k).
const board = (f) => exec(`${home()}/.local/bin/pde`, ["board", f.cwd ?? home()])
  .then((r) => r.code && failed("OpenSpec board")(r.stderr.trim() || "pde board failed"))
  .catch(failed("OpenSpec board"));
// Terminal-text annotations (mods/pointwise-annotate; the TUI's herdr-annotate on the same keys).
const notes = (p) => (f) => openOverlay({ mod: "pointwise-annotate", kind: "window", key: "pointwise-annotate",
  keep: true, width: 560, height: 520, props: p(f) });
const row = (key, label, go, icon, bind, extra = {}) => ({ key, label, go, icon, bind, ...extra });

// Icons: Nerd Font (Font Awesome range). Colors: the theme's ansi, one per group.
const GROUPS = [
  ["Navigate", "ansi4", [
    // Going somewhere, one group: anything (agents, panes, tabs, spaces), a file, text, a space.
    row("g", "+go to", null, "\uf124", null, { kids: [
      row("g", "anything", mod("goto"), "", "mod.open:goto"),
      row("f", "a file", mod("go-to-file"), "", "mod.open:go-to-file"),
      row("/", "text in files", popup("search"), "", "popup.search"),
      row("s", "a space (sidebar)", mod("pde-picker"), "\uf009"),
    ] }),
    row("h", "prev tab", () => run("tab.prev"), "", "tab.prev"),
    row("l", "next tab", () => run("tab.next"), "", "tab.next"),
    row("1-9", "tab N", (_f, k) => run("tab.select", { index: Number(k) }), "\uf2d0", "tab.select:1"),
    row("s", "+spaces", null, "\uf009", null, { kids: [
      row("1-9", "space N", (_f, k) => run("space.select", { index: Number(k) }), "\uf009", "space.select:1"),
      row("N", "new space", () => run("space.new"), "\uf067", "space.new"),
      row("D", "close space", (f) => run("space.close", { id: f.space }), "\uf00d", "space.close"),
      row("W", "rename space", (f) => run("space.rename", { id: f.space }), ""),
      row("w", "picker", mod("pde-picker"), "", "mod.open:pde-picker"),
    ] }),
    // The TUI's W is Herdr's own sidebar-by-keyboard (navigate mode); here the picker is closest.
    row("W", "jump to a space", mod("pde-picker"), "\uf009"),
    row("t", "+tabs", null, "\uf2d0", null, { kids: [
      row("c", "new tab", (f) => run("tab.new", { space: f.space }), "", "tab.new"),
      row("r", "rename tab", (f) => run("tab.rename", { id: f.tab }), "", "tab.rename"),
      row("x", "close tab", (f) => run("tab.close", { id: f.tab }), "\uf00d", "tab.close"),
    ] }),
  ]],
  ["Panes", "ansi6", [
    row("z", "zoom pane", (f) => run("pane.zoom", pane(f)), "", "pane.zoom"),
    row("left", "pane left", () => run("pane.go", { direction: "left" }), "\uf060", "pane.go:left"),
    row("down", "pane below", () => run("pane.go", { direction: "down" }), "\uf063", "pane.go:down"),
    row("up", "pane above", () => run("pane.go", { direction: "up" }), "\uf062", "pane.go:up"),
    row("right", "pane right", () => run("pane.go", { direction: "right" }), "\uf061", "pane.go:right"),
    row("p", "+panes", null, "\uf0db", null, { kids: [
      row("v", "split right", (f) => run("pane.split", { direction: "right", ...pane(f) }), "", "pane.split:right"),
      row("-", "split down", (f) => run("pane.split", { direction: "down", ...pane(f) }), "", "pane.split:down"),
      row("x", "close pane", (f) => run("pane.close", pane(f)), "", "pane.close"),
      row("P", "rename pane", (f) => run("pane.rename", pane(f)), "\uf044", "pane.rename"),
      row("y", "yazi", (f) => run("pane.split", { direction: "right", argv: ["yazi"], ...pane(f) }), ""),
      row("Y", "yazi in a new tab", (f) => run("tab.new", { space: f.space, argv: ["yazi"] }), "\uf07c"),
      row("left", "swap left", (f) => run("pane.swap", { direction: "left", ...pane(f) }), "\uf060", "pane.swap:left"),
      row("down", "swap down", (f) => run("pane.swap", { direction: "down", ...pane(f) }), "\uf063", "pane.swap:down"),
      row("up", "swap up", (f) => run("pane.swap", { direction: "up", ...pane(f) }), "\uf062", "pane.swap:up"),
      row("right", "swap right", (f) => run("pane.swap", { direction: "right", ...pane(f) }), "\uf061", "pane.swap:right"),
    ] }),
  ]],
  ["View", "ansi2", [
    row("e", "sidebar", () => run("layout.toggle", { id: "sidebar" }), ""),
    row("E", "editor", view("editor"), "", "tabs-names.toggle-editor"),
    row("c", "chat", view("chat"), "", "view.chat"),
    row("S", "one / side / stacked", view("cycle"), ""),
    row("f", "files", popup("files"), "", "popup.files"),
    row("j", "git / jj", popup("git"), "", "popup.git"),
    row("/", "search", popup("search"), "", "popup.search"),
    row("Z", "zen", view("zen"), ""),
  ]],
  ["Agents", "ansi5", [
    row("⌥1-9", "agent N", (_f, k) => run("agent.select", { index: Number(k) }), "", "agent.select:1"),
    row("enter", "send / approve review", popup("submit"), ""),
    row(":", "go to line", null, "\uf292", null, { when: reviewing, entry: true }),
    row("a", "+agents", null, "\uf0c0", null, { kids: [
      row("p", "prev agent", () => run("agent.prev"), "", "agent.prev"),
      row("n", "next agent", () => run("agent.next"), "", "agent.next"),
      row("1-9", "agent N", (_f, k) => run("agent.select", { index: Number(k) }), "\uf0c0", "agent.select:1"),
    ] }),
    row("r", "+review", null, "\uf06e", null, { kids: [
      row("a", "review changes", popup("review"), "", "popup.review"),
      row("A", "review in browser", popup("browser"), ""),
      row("d", "review doc", popup("doc"), ""),
      row("M", "comment on reply", popup("last"), ""),
      row("o", "open changed files", popup("changed"), ""),
      row("i", "inline diff", mod("nvim-diff"), "", "mod.open:nvim-diff"),
      row("V", "side by side / inline", splitView, "", null, { when: inNeovim }),
    ] }),
    row("n", "+notes", null, "\uf075", null, { kids: [
      row("b", "annotate selected text", notes((f) => ({ add: f.terminal })), "\uf075"),
      row("B", "send annotations to agent", notes(() => ({ send: true })), "\uf1d8"),
      row("k", "list annotations", notes(() => ({})), "\uf0ca"),
    ] }),
    row("w", "+worktree", null, "\ue725", null, { kids: [
      row("G", "new worktree", worktree("new", { width: 460, height: 280 }), ""),
      row("O", "open worktree", worktree("open", { width: 560, height: 480 }), ""),
    ] }),
  ]],
  ["Apps", "ansi3", [
    row("space", "palette", () => run("app.palette"), "", "app.palette"),
    row("?", "keys", () => run("app.help"), "", "app.help"),
    row("m", "+spotify", null, "", null, { kids: [
      row("o", "open player", mod("spotify-mini"), "", "mod.open:spotify-mini"),
      row("p", "play / pause", () => run("spotify-mini.toggle"), "", "spotify-mini.toggle"),
      row("n", "next track", () => run("spotify-mini.next"), "", "spotify-mini.next"),
      row("b", "previous track", () => run("spotify-mini.previous"), "", "spotify-mini.previous"),
      row("+", "louder", () => run("spotify-mini.louder"), "", "spotify-mini.louder"),
      row("-", "quieter", () => run("spotify-mini.quieter"), "", "spotify-mini.quieter"),
      row("l", "like", () => run("spotify-mini.like"), "", "spotify-mini.like"),
    ] }),
    row("o", "+open", null, "\uf08e", null, { kids: [
      row("K", "openspec board", board, "\uf0db"),
      row("C", "calendar", mod("gcal"), "", "mod.open:gcal"),
      row("i", "inbox (terminal)", popup("inbox-tui"), "", "popup.inbox-tui"),
      row("I", "inbox (browser)", () => exec(`${home()}/.local/bin/pde`, ["inbox"]).catch(failed("Inbox")), ""),
      row("m", "markdown preview", popup("md"), "\uf48a", "popup.md"),
      row("u", "usage", mod("agent-usage"), "", "mod.open:agent-usage"),
    ] }),
    row(",", "+settings", null, "\uf013", null, { kids: [
      row("s", "settings", () => run("app.settings"), "\uf013", "app.settings"),
      row("L", "layout", () => run("layout.switch"), "", "layout.switch"),
      row("H", "hide names", () => run("hide-names.toggle"), "", "hide-names.toggle"),
      row("q", "quick actions", mod("quick-actions"), "", "mod.open:quick-actions"),
    ] }),
  ]],
];
// Every row knows its group's color.
const TOP = GROUPS.flatMap(([, color, rows]) => rows.map((r) => ({ ...r, color, kids: r.kids?.map((k) => ({ ...k, color })) })));

const shown = (rows, f) => rows.filter((r) => !r.when || r.when(f));
const find = (rows, k) => rows.find(({ key }) => key === k || (key === "1-9" && /^[1-9]$/.test(k)));
// Named keys as which-key shows them.
const SHOW = { space: "␣", enter: "↩", left: "←", right: "→", up: "↑", down: "↓" };
const NAMED = new Set(["space", "enter", "left", "right", "up", "down"]);
const MODIFIER = new Set(["shift", "control", "alt", "platform", "function", "capslock"]);

// which-key's order: numbers, then letters (a before A), then symbols, then space, groups last.
const rank = (r) => {
  const c = r.key === "1-9" ? "1" : r.key.length > 1 ? " " : r.key[0];
  const kind = /[0-9]/.test(c) ? 0 : /[a-z]/i.test(c) ? 1 : c === " " ? 3 : 2;
  return [r.kids ? 1 : 0, kind, c.toLowerCase(), c === c.toLowerCase() ? 0 : 1, r.key];
};
const order = (a, b) => {
  const x = rank(a), y = rank(b);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return 0;
};

// A keys.json chord as the Mac menus write it: ctrl-cmd-2 -> ⌃⌘2, cmd-shift-f -> ⇧⌘F.
const GLYPH = { ctrl: "⌃", alt: "⌥", shift: "⇧", cmd: "⌘" };
const NAMES = { left: "←", right: "→", up: "↑", down: "↓", enter: "↩", tab: "⇥", space: "␣", escape: "⎋" };
function chord(k) {
  const parts = k.endsWith("--") ? [...k.slice(0, -2).split("-"), "-"] : k.split("-");
  const key = parts.pop();
  const mods = ["ctrl", "alt", "shift", "cmd"].filter((m) => parts.includes(m)).map((m) => GLYPH[m]).join("");
  return mods + (NAMES[key] ?? (key.length === 1 || /^f\d+$/.test(key) ? key.toUpperCase() : key));
}
// The row's direct key, if keys.json has one outside mod and terminal sections.
function direct(bind, all) {
  if (!bind) return "";
  const hit = all.find((k) => k.action === bind && !k.keys.includes(" ") && !/^(mod|terminal)/.test(k.section));
  return hit ? chord(hit.keys) + (/^(agent|tab|space)\.select:1$/.test(bind) ? "-9" : "") : "";
}
const ROW = 22; // px, for ctrl+d / ctrl+u

export default class Leader extends View {
  init(_props, cx) {
    this.f = focused() ?? {};
    this.group = null; // the open group's row (+spotify), or null for the top list
    this.line = null; // after `:`, the line number typed so far
    this.scroll = ScrollHandle.new();
    this.handle = cx.focus_handle();
    this.handle.focus();
  }

  rows() {
    return shown(this.group?.kids ?? TOP, this.f).sort(order);
  }

  // Half a window of rows down (d) or up (u), as which-key's ctrl+d / ctrl+u.
  page(dir) {
    const n = this.rows().length, top = Math.floor(Math.abs(this.scroll.offset().y) / ROW);
    const seen = Math.max(1, Math.floor(this.scroll.viewport_size().height / ROW)), half = Math.max(1, Math.floor(seen / 2));
    this.scroll.scroll_to_item(dir === "d" ? Math.min(n - 1, top + seen - 1 + half) : Math.max(0, top - half));
  }

  close() {
    closeOverlay(props().overlay);
  }

  key(e, cx) {
    if (MODIFIER.has(e.key)) return;
    // `:` then digits, Enter: Plannotator's review goes to that line. Anything else closes.
    if (this.line !== null) {
      cx.stop_propagation();
      if (/^[0-9]$/.test(e.key_char ?? "")) this.line += e.key_char;
      else if (e.key === "backspace") this.line = this.line ? this.line.slice(0, -1) : null;
      else { const n = this.line; this.close(); if (e.key === "enter" && n) goLine(n); return; }
      return cx.notify();
    }
    const m = e.modifiers;
    if (m.control && (e.key === "d" || e.key === "u")) { cx.stop_propagation(); this.page(e.key); cx.notify(); return; }
    if (e.key === "backspace" && this.group) { cx.stop_propagation(); this.group = null; cx.notify(); return; }
    // ⌥1-9: agent N, as the TUI's focus_agent.
    if (m.alt && !m.control && !m.platform && /^[1-9]$/.test(e.key)) {
      cx.stop_propagation(); this.close(); run("agent.select", { index: Number(e.key) }); return;
    }
    // ctrl/cmd/alt chords aren't leader keys: close and let them through.
    const k = m.control || m.platform || m.alt ? "" : NAMED.has(e.key) ? e.key : (e.key_char ?? e.key);
    const hit = find(this.rows(), k);
    if (hit || e.keystroke === "ctrl-space" || e.key === "escape") cx.stop_propagation();
    if (hit?.kids) { this.group = hit; cx.notify(); return; }
    if (hit?.entry) { this.line = ""; cx.notify(); return; }
    this.close();
    hit?.go(this.f, k);
  }

  render() {
    const t = theme(), all = keys() ?? [];
    // The popup is as big as what it draws: drawing the whole window lets the list sit in its
    // bottom-right corner. Window pixels over Herdr's zoom are the units elements use.
    const z = Number(settings().zoom) || 1;
    const win = globalThis.window?.viewport_size?.() ?? { width: 1200 * z, height: 800 * z }; // none under `herdr-app check`
    // Neovim's which-key in Kanagawa: keys blue (ansi4), labels yellow (ansi11), groups violet
    // italic (ansi5), arrows and hints grey italic (ansi8), title violet-grey (ansi13).
    const mono = String(settings().font_family ?? "JetBrainsMono Nerd Font");
    const c = (n, fallback) => t[`ansi${n}`] ?? fallback;
    const line = (r) =>
      h_flex().h(ROW).flex_none().items_center().whitespace_nowrap()
        .child(div().w(30).flex_none().text_color(c(4, t.accent)).child(SHOW[r.key] ?? r.key))
        .child(div().w(22).flex_none().italic().text_color(c(8, t.dim)).child("→"))
        .child(div().w(22).flex_none().text_color(t[r.color] ?? t.accent).child(r.icon ?? "•"))
        .child(r.kids ? div().italic().text_color(c(5, t.accent)).child(r.label) : div().text_color(c(11, t.foreground)).child(r.label))
        .child(div().flex_1().min_w(24))
        .child(div().text_color(c(8, t.dim)).child(direct(r.bind, all)));
    const hint = (k, word) => h_flex().gap(5).child(div().text_color(c(4, t.accent)).child(k)).child(div().italic().text_color(c(8, t.dim)).child(word));
    const title = "⌃␣" + (this.line !== null ? " :" : this.group ? ` » ${this.group.label}` : ""); // which-key's "␣ » +search"
    const entry = h_flex().h(ROW).items_center().child(div().text_color(c(4, t.accent)).child(":"))
      .child(div().text_color(c(11, t.foreground)).child(this.line ?? "")).child(div().w(8).h(16).bg(t.foreground))
      .child(div().pl(12).italic().text_color(c(8, t.dim)).child("go to line"));
    // Above the status bar; zen (view mod) hides it, so then lower.
    const box = v_flex().absolute().right(24).bottom(shared("view.zen") ? 16 : 44).max_h("75%").min_w(380)
      .bg(t.background).border(1).border_color(t.foreground).rounded(8).font_family(mono).text_size(14)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      // The title tab on the top border, like which-key's.
      .child(div().absolute().top(-11).left(14).px(5).bg(t.chrome).font_family(mono).font_bold().text_color(c(13, t.dim)).child(title))
      .child(v_flex().id("leader-rows").flex_1().min_h(0).pt(12).px(12).font_family(mono).overflow_y_scroll().track_scroll(this.scroll)
        .when(this.line !== null, (el) => el.child(entry)).when(this.line === null, (el) => el.children(this.rows().map(line))))
      .child(h_flex().flex_none().gap(14).px(12).py(6).font_family(mono).text_size(12)
        .when(this.line !== null, (el) => el.child(hint("↩", "go")))
        .child(hint("esc", "close")).when(Boolean(this.group) || this.line !== null, (el) => el.child(hint("⌫", "back")))
        .when(this.line === null, (el) => el.child(hint("⌃D/⌃U", "scroll"))));
    return div().id("leader").w(win.width / z).h(win.height / z).relative().track_focus(this.handle)
      .on_key_down((e, cx) => this.key(e, cx))
      .on_mouse_down("left", () => this.close())
      .child(box);
  }
}
