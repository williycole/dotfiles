// Leader: a which-key popup for ctrl+space, mirroring the Herdr TUI prefix
// (~/.config/herdr/config.toml). One keypress runs an action and closes it;
// Esc, ctrl+space or any unknown key just closes it.
// Bind it in keys.json: "global": { "ctrl-space": "mod.open:leader" }.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { run, props, closeOverlay, openOverlay, focused, theme, panes, exec, home, notify } from "herdr";

// The whole key map. [key, label, action(f, key)]; `f` is focused() captured
// when the popup opened, so pane/tab actions hit what you were looking at.
const pane = (f) => (f.pane ? { pane: f.pane } : {});
const view = (cmd) => () => run(`view.${cmd}`); // view mod: editor and chat, one at a time or both
const popup = (kind) => () => run(`popup.${kind}`); // popup mod: big centered Review, Git, Files, Search
// Rows with a 4th element only show when it says so: here, while Neovim has the keyboard.
const inNeovim = (f) => /vim/i.test(panes().find((p) => p.pane === f.pane)?.program?.key ?? "");
// Neovim's diff: inline <-> side by side (nvim/lua/pde.lua, through its socket in ~/.cache/pde).
const splitView = (f) => exec("nvim", ["--server", `${home()}/.cache/pde/${f.terminal}.sock`,
  "--remote-expr", "luaeval('vim.schedule(require(\"pde\").toggle_split) or 1')"]);
// Plannotator code review of the tab's work; your notes go to the tab's agent.
const tabAgent = (f) => panes().find((p) => p.tab === f.tab && p.terminal && (p.app || p.program?.agent));
const failed = (title) => (e) => notify({ title, body: String(e?.message ?? e), level: "error" });
const withAgent = (go) => (f) => {
  const a = tabAgent(f);
  if (!a) return notify({ title: "Review", body: "No agent in this tab", level: "warning" });
  go(a).then((r) => r.code && failed("Review")({ message: r.stderr.trim() || r.stdout.trim() }), failed("Review"));
};
// In the browser (Guided Reviews and the rest): runs in a background hc terminal so it can
// take as long as you like; whatever you send back (notes or an approval) goes to the agent.
const REVIEW_SH = `msg=$(plannotator review --gate --json "$1" | jq -rRn '[inputs | fromjson? | objects | select(.decision)]
  | last | select(. and .decision != "dismissed")
  | if .decision == "approved" and .message == "" then "Code review: approved." else .message end')
[ -n "$msg" ] && hc send "$2" "$msg"`;
const reviewBrowser = withAgent((a) => exec("hc", ["run", "--bg", "--no-parent", "--rm", "--cwd", a.cwd ?? home(),
  "--", "sh", "-c", REVIEW_SH, "review", a.cwd ?? ".", a.terminal]));
const worktree = (action, size) => (f) =>
  openOverlay({ mod: "worktree", kind: "dialog", ...size, props: { space: f.space, folder: f.cwd ?? undefined, action } });

const GROUPS = [
  ["Navigate", [
    ["g", "goto", () => run("mod.open", { name: "goto" })],
    ["h", "prev tab", () => run("tab.prev")],
    ["l", "next tab", () => run("tab.next")],
    ["t", "new tab", (f) => run("tab.new", { space: f.space })],
    ["r", "rename tab", (f) => run("tab.rename", { id: f.tab })],
    ["R", "rename space", (f) => run("space.rename", { id: f.space })],
  ]],
  ["Panes", [
    ["|", "split right", (f) => run("pane.split", { direction: "right", ...pane(f) })],
    ["-", "split down", (f) => run("pane.split", { direction: "down", ...pane(f) })],
    ["x", "close pane", (f) => run("pane.close", pane(f))],
    ["z", "zoom pane", (f) => run("pane.zoom", pane(f))],
    ["y", "yazi", (f) => run("pane.split", { direction: "right", argv: ["yazi"], ...pane(f) })],
  ]],
  ["View", [
    ["e", "sidebar", () => run("layout.toggle", { id: "sidebar" })],
    ["c", "chat", view("chat")],
    ["s", "one / side / stacked", view("cycle")],
    ["f", "files", popup("files")],
    ["G", "git / jj", popup("git")],
    ["D", "inline diff", () => run("mod.open", { name: "nvim-diff" })],
    ["v", "side by side / inline", splitView, inNeovim],
    ["/", "search", popup("search")],
  ]],
  ["Agents", [
    ["p", "prev agent", () => run("agent.prev")],
    ["n", "next agent", () => run("agent.next")],
    ["1-9", "agent N", (_f, k) => run("agent.select", { index: Number(k) })],
    ["o", "open worktree", worktree("open", { width: 560, height: 480 })],
    ["W", "new worktree", worktree("new", { width: 460, height: 280 })],
    ["a", "review changes", popup("review")],
    ["O", "open changed files", popup("changed")],
    ["A", "review in browser", reviewBrowser],
  ]],
  ["Apps", [
    ["space", "palette", () => run("app.palette")],
    ["?", "keys", () => run("app.help")],
    ["m", "spotify", () => run("mod.open", { name: "spotify-mini" })],
    ["C", "calendar", () => run("mod.open", { name: "gcal" })],
    ["u", "usage", () => run("mod.open", { name: "agent-usage" })],
    ["L", "layout", () => run("layout.switch")],
  ]],
];

const shown = (rows, f) => rows.filter((r) => !r[3] || r[3](f));
const find = (k, f) => GROUPS.flatMap(([, rows]) => shown(rows, f)).find(([key]) => key === k || (key === "1-9" && /^[1-9]$/.test(k)));
const MODIFIER = new Set(["shift", "control", "alt", "platform", "function", "capslock"]);

export default class Leader extends View {
  init(_props, cx) {
    this.f = focused() ?? {};
    this.handle = cx.focus_handle();
    this.handle.focus();
  }

  key(e, cx) {
    if (MODIFIER.has(e.key)) return;
    const m = e.modifiers;
    // ctrl/cmd/alt chords aren't leader keys: close and let them through.
    const k = m.control || m.platform || m.alt ? "" : e.key === "space" ? "space" : (e.key_char ?? e.key);
    const hit = find(k, this.f);
    if (hit || e.keystroke === "ctrl-space" || e.key === "escape") cx.stop_propagation();
    closeOverlay(props().overlay);
    hit?.[2](this.f, k);
  }

  render() {
    const t = theme();
    const row = ([key, label]) =>
      h_flex().gap(8).items_center().h(22)
        .child(div().min_w(38).text_color(t.accent).font_semibold().child(key === "1-9" ? "1–9" : key))
        .child(div().text_color(t.muted).child("→"))
        .child(div().text_color(t.foreground).child(label));
    return v_flex().id("leader").track_focus(this.handle).on_key_down((e, cx) => this.key(e, cx))
      .w_full().p(16).gap(12).bg(t.popover).text_size(13)
      .child(h_flex().items_center()
        .child(div().flex_1().text_size(12).text_color(t.dim).child("ctrl+space"))
        .child(div().text_size(11).text_color(t.dim).child("esc close")))
      .child(h_flex().gap(24).items_start().children(GROUPS.map(([name, rows]) =>
        v_flex().flex_1().gap(2)
          .child(div().pb(4).text_size(11).font_semibold().text_color(t.dim).child(name.toUpperCase()))
          .children(shown(rows, this.f).map(row)))));
  }
}
