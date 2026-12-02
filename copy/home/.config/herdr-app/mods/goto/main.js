// Go to: every agent and terminal pane, grouped by space, most urgent first; sub-agents
// (no pane) under their parent. A port of the Herdr TUI's Goto picker (prefix+g).
//
// The popup opens with the keyboard on the list, as in the TUI:
//   ↑/↓, j/k, ctrl-n/ctrl-p  move              ←/→  first row of the previous/next space
//   enter, click             go                b w i d  toggle blocked/working/idle/done, a  all
//   /                        search            any other letter starts a search with it
//   esc                      close
// In the search field typing filters; ↑/↓ and ctrl-n/ctrl-p still move, enter goes, tab hands
// the keyboard back to the list (where b/w/i/d work again), esc closes.

import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input, ScrollHandle } from "gpui-base";
import { panes, spaces, terminals, theme, run, props, closeOverlay, nextCommand, checking, keys, home } from "herdr";

const RANK = { blocked: 4, done: 3, working: 2, idle: 1 };
const KEYS = { b: "blocked", w: "working", i: "idle", d: "done" };
const KEY_OF = { blocked: "b", done: "d", working: "w", idle: "i" };
const CHIPS = ["blocked", "done", "working", "idle"];
const HEAD_H = 28, ROW_H = 30, LIST_MAX = 420; // ponytail: fixed cap (~14 rows); measure the window if it clips

// From the agents mod: drops the status glyph or spinner an agent puts before its title.
const clean = (s) => (s ?? "").replace(/^(?:\[ [!.] \] |[✋⏳]️?(?=\s)|(?!(?:\p{Emoji}️|[#*]⃣))[^\p{L}\p{N}\p{Ps}\p{Pi}\p{Emoji_Presentation}])+/u, "").trim();
// A title worth showing: not the address, the program, a path or user@host.
function telling(p) {
  const s = clean(p.title);
  return s && s !== p.terminal && s !== p.program?.name && s.toLowerCase() !== p.program?.key && !/^[~/]/.test(s) && !s.includes("@");
}
// A sub-agent's raw word, as the agents mod reads it: error counts as blocked, done reports to the parent.
const kidStatus = (s) => (s === "error" ? "blocked" : s === "done" ? "idle" : RANK[s] ? s : null);
const tabLabel = (tab) => (tab.named ? tab.name : `tab ${tab.name}`);
function short(d) {
  const h = home();
  return d && h && (d === h || d.startsWith(h + "/")) ? "~" + d.slice(h.length) : d ?? "";
}

// A text field keeps ↑/↓/tab for itself, so those keys are bound as deep as the field sits; their
// actions arrive at nextCommand(). Herdr drops script bindings when keys.json changes: bind again then.
let bound = null;
function bindFieldKeys(cx) {
  const sig = JSON.stringify(keys() ?? []);
  if (sig === bound) return;
  const context = "mod == goto > Input";
  try {
    cx.bind_keys([["up", "up"], ["down", "down"], ["ctrl-p", "up"], ["ctrl-n", "down"], ["tab", "list"]]
      .map(([keystroke, c]) => ({ keystroke, action: `goto.${c}`, context })));
  } catch (e) {
    console.log(`goto: field keys not bound: ${e}`);
  }
  bound = sig;
}

function icon(p, t) {
  if (!p?.icon) return div().w(14).flex_none();
  return p.tint ? svg(p.icon).size(14).flex_none().text_color(t.foreground) : image(p.icon).w(14).h(14).flex_none();
}

export default class Goto extends View {
  init(_props, cx) {
    this.overlay = props()?.overlay;
    this.only = new Set();
    this.selKey = null;
    this.typing = false;
    this.scroll = ScrollHandle.new();
    this.handle = cx.focus_handle();
    this.input = InputState.new({ placeholder: "Search agents, terminals, folders, spaces" });
    this.input.on("change", (_e, cx) => { this.selKey = null; cx.notify(); });
    this.input.on("submit", () => this.go(this.current(this.rows())));
    this.input.on("focus", (_e, cx) => { this.typing = true; cx.notify(); });
    this.input.on("blur", (_e, cx) => { this.typing = false; cx.notify(); });
    this.handle.focus();
    // As picker/go-to-file do: the opening popup can take the keyboard back once.
    cx.timer.after(600, () => { if (!this.typing) this.handle.focus(); });
    if (checking()) return;
    bindFieldKeys(cx);
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "up" || c === "down") this.move(c === "up" ? -1 : 1);
        else if (c === "list") this.handle.focus();
        cx.notify();
      }
    });
  }

  // Sub-agents without a pane under `addr`, depth first.
  kids(live, withPane, addr, depth, space, tab, group) {
    return live.filter((k) => k.parent === addr && !withPane.has(k.address)).flatMap((k) => [
      { key: k.address, group, space, tab, terminal: k.address, program: k.program, status: kidStatus(k.status), depth,
        label: k.name || k.template || k.address, cwd: short(k.cwd), branch: null },
      ...this.kids(live, withPane, k.address, depth + 1, space, tab, group),
    ]);
  }

  // Groups by space, most urgent first (current space first among equals); inside, a pane and its
  // sub-agents move together, ranked by the most urgent of them. Plain terminals rank last.
  rows() {
    const live = terminals().filter((k) => k.state === "live");
    const all = panes().filter((p) => p.terminal);
    const withPane = new Set(all.map((p) => p.terminal));
    const rank = (r) => RANK[r.status] ?? 0;
    const groups = spaces().map((space, si) => {
      const group = { head: true, key: `head-${space.id}`, space };
      const entries = space.tabs.flatMap((tab) => all.filter((p) => p.tab === tab.id).map((p) => {
        const label = p.name || (telling(p) ? clean(p.title) : tabLabel(tab));
        const top = { key: p.pane, group, space, tab, pane: p.pane, terminal: p.terminal, program: p.program, status: p.status, depth: 0,
          label, note: label !== tabLabel(tab) && (tab.named || space.tabs.length > 1) ? tabLabel(tab) : "",
          title: p.title, cwd: short(p.cwd), branch: p.branch };
        const rows = [top, ...this.kids(live, withPane, p.terminal, 1, space, tab, group)];
        return { rank: Math.max(...rows.map(rank)), rows };
      }));
      entries.sort((a, b) => b.rank - a.rank);
      return { group, si, rank: Math.max(0, ...entries.map((e) => e.rank)), rows: entries.flatMap((e) => e.rows) };
    });
    groups.sort((a, b) => b.rank - a.rank || b.group.space.active - a.group.space.active || a.si - b.si);

    const counts = {};
    const words = this.input.value().toLowerCase().split(/\s+/).filter(Boolean);
    const keep = (r) => {
      if (this.only.size && !this.only.has(r.status)) return false;
      const hay = [r.space.name, r.space.machine, r.program?.name, r.program?.key, r.label, r.title, r.tab.name, r.cwd, r.branch, r.status].join(" ").toLowerCase();
      return words.every((w) => hay.includes(w));
    };
    const list = [];
    for (const g of groups) {
      g.rows.forEach((r) => { if (r.status) counts[r.status] = (counts[r.status] ?? 0) + 1; });
      const shown = g.rows.filter(keep);
      if (shown.length) list.push(g.group, ...shown);
    }
    return { list, picks: list.filter((r) => !r.head), counts };
  }

  current(v) {
    return v.picks.find((r) => r.key === this.selKey) ?? v.picks[0];
  }

  // Scrolls the row into view; its group's title too when going up.
  reveal(v, r, up) {
    const i = v.list.indexOf(r);
    this.scroll.scroll_to_item(up && v.list[i - 1]?.head ? i - 1 : i);
  }

  move(d) {
    const v = this.rows(), n = v.picks.length;
    if (!n) return;
    const i = Math.max(0, v.picks.indexOf(this.current(v)));
    const r = v.picks[(i + d + n) % n];
    this.selKey = r.key;
    this.reveal(v, r, d < 0 || r === v.picks[0]);
  }

  // ←/→: the first row of the previous/next space, without wrapping (as in the TUI).
  hop(d) {
    const v = this.rows(), heads = v.list.filter((r) => r.head);
    const head = heads[heads.indexOf(this.current(v)?.group) + d];
    if (!head) return;
    const r = v.list[v.list.indexOf(head) + 1];
    this.selKey = r.key;
    this.reveal(v, r, true);
  }

  toggle(s) {
    if (this.only.has(s)) this.only.delete(s);
    else this.only.add(s);
    this.selKey = null;
  }

  search(seed) {
    if (seed) {
      const v = this.input.value() + seed;
      this.input.set_value(v);
      this.input.set_selected_range({ start: v.length, end: v.length });
    }
    this.input.focus();
  }

  dismiss() {
    closeOverlay(this.overlay);
  }

  go(r) {
    if (!r) return;
    this.dismiss();
    // A sub-agent has no pane: peek at it over the shown tab (keep or go from there).
    if (!r.pane) return run("terminal.peek", { terminal: r.terminal });
    if (!r.space.active) run("space.select", { id: r.space.id });
    if (!r.tab.active) run("tab.select", { id: r.tab.id });
    run("pane.focus", { pane: r.pane });
  }

  key(e, cx) {
    if (e.key === "escape") return this.dismiss();
    if (!this.handle.is_focused()) return; // the field has the keyboard: its own keys and the bound ones
    const m = e.modifiers, k = e.keystroke;
    const ch = m.control || m.platform || m.alt ? null : e.key_char;
    if (k === "down" || k === "ctrl-n" || ch === "j") this.move(1);
    else if (k === "up" || k === "ctrl-p" || ch === "k") this.move(-1);
    else if (k === "left" || k === "right") this.hop(k === "left" ? -1 : 1);
    else if (k === "enter") return this.go(this.current(this.rows()));
    else if (KEYS[ch]) this.toggle(KEYS[ch]);
    else if (ch === "a") this.only.clear();
    else if (ch === "/") this.search("");
    else if (ch && ch.trim()) this.search(ch);
    else return;
    cx.stop_propagation();
    cx.notify();
  }

  status(t, s) {
    const cell = h_flex().w(74).flex_none().gap(6).items_center().justify_end().text_size(11.5);
    if (!s) return cell;
    const glyph = s === "working"
      ? svg("mods/workspace-chrome/spinner.svg").size(11).flex_none().text_color(t.working).spin(900)
      : div().flex_none().text_color(t[s]).child(s === "idle" ? "○" : "●");
    return cell.child(glyph).child(div().text_color(t[s]).child(s));
  }

  head(t, r) {
    const s = r.space;
    return h_flex().flex_none().h(HEAD_H).px(10).gap(6).items_end().pb(4).text_size(11).font_semibold().text_color(t.dim)
      .child(div().truncate().child(s.name))
      .when(Boolean(s.machine), (el) => el.child(div().flex_none().font_normal().child(`on ${s.machine}`)))
      .when(s.active, (el) => el.child(div().flex_none().font_normal().child("· current")));
  }

  row(t, r, on) {
    return h_flex().id(`goto-${r.key}`).flex_none().h(ROW_H).mx(2).pl(10 + r.depth * 18).pr(10).gap(10).items_center().rounded(7).cursor_pointer()
      .when(on, (el) => el.bg(t.hover))
      .hover((s) => s.bg(t.hover))
      .on_click(() => this.go(r))
      .when(r.depth > 0, (el) => el.child(div().flex_none().text_color(t.dim).child("↳")))
      .child(icon(r.program, t))
      .child(div().flex_none().w(84).truncate().text_size(12).text_color(t.muted).child(r.program?.name ?? ""))
      .child(h_flex().flex_1().min_w(0).gap(6).items_center()
        .child(div().min_w(0).truncate().text_color(t.foreground).child(r.label))
        .when(Boolean(r.note), (el) => el.child(div().flex_none().text_size(11.5).text_color(t.dim).child(`· ${r.note}`))))
      .child(div().flex_none().w(180).truncate().text_ellipsis_start().text_size(11.5).text_color(t.dim).child(r.cwd))
      .child(this.status(t, r.status));
  }

  chip(t, s, n) {
    const on = this.only.has(s);
    return h_flex().id(`goto-chip-${s}`).flex_none().h(22).px(8).gap(5).items_center().rounded(6).border_1()
      .border_color(on ? t[s] : t.border).when(on, (el) => el.bg(t[s] + "26"))
      .cursor_pointer().hover((el) => el.bg(t.hover))
      .on_click((_e, cx) => { this.toggle(s); cx.notify(); })
      .child(div().text_size(10.5).text_color(t.dim).child(KEY_OF[s]))
      .child(div().text_size(11.5).text_color(on ? t[s] : t.muted).child(s))
      .child(div().text_size(11.5).text_color(n ? t[s] : t.dim).child(String(n)));
  }

  render() {
    const t = theme();
    const v = this.rows();
    const sel = this.current(v);
    this.selKey = sel?.key ?? null;
    const hint = this.typing
      ? "↑↓ move · ↵ go · tab back to list · esc close"
      : "↑↓ j k move · ←→ space · ↵ go · / search · b w i d status · a all · esc close";
    return v_flex().id("goto").track_focus(this.handle).size_full().min_h(0).p(16).gap(10).bg(t.popover).text_size(13)
      .on_key_down((e, cx) => this.key(e, cx))
      .child(h_flex().flex_none().items_center()
        .child(div().flex_1().text_size(15).font_semibold().text_color(t.foreground).child("Go to"))
        .child(div().id("goto-esc").px(6).py(2).rounded(5).text_size(11).text_color(t.dim).cursor_pointer()
          .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(() => this.dismiss()).child("Esc")))
      .child(h_flex().flex_none().h(34).px(10).gap(8).items_center().rounded(8).border_1()
        .border_color(this.typing ? t.accent : t.border).bg(t.background)
        .child(svg("mods/workspace-chrome/search.svg").size(14).flex_none().text_color(t.dim))
        .child(Input.new(this.input).flex_1().h_full().text_size(12.8).text_color(t.foreground))
        .when(!this.typing, (el) => el.child(div().flex_none().px(5).rounded(4).border_1().border_color(t.border).text_size(10.5).text_color(t.dim).child("/"))))
      .child(h_flex().flex_none().gap(6).items_center()
        .children(CHIPS.map((s) => this.chip(t, s, v.counts[s] ?? 0)))
        .child(div().flex_1())
        .when(this.only.size > 0, (el) => el.child(div().id("goto-all").px(6).py(2).rounded(5).text_size(11).text_color(t.dim).cursor_pointer()
          .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click((_e, cx) => { this.only.clear(); cx.notify(); }).child("a  all"))))
      .child(v.list.length
        // A popup sizes to its content: the list needs a height of its own (it may still shrink).
        ? v_flex().id("goto-list").h(Math.min(LIST_MAX, v.list.reduce((n, r) => n + (r.head ? HEAD_H : ROW_H), 0))).min_h(0)
          .overflow_y_scrollbar().track_scroll(this.scroll)
          .children(v.list.map((r) => (r.head ? this.head(t, r) : this.row(t, r, r === sel))))
        : div().flex_none().py(20).text_center().text_color(t.dim).child("Nothing matches"))
      .child(div().flex_none().text_size(11).text_color(t.dim).truncate().child(hint));
  }
}
