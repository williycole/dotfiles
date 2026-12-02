// The flip slot: one place right of Neovim that shows Chat (the tab's agent pane), Files, Git,
// Diff or Search, one at a time.
//   Chat:   the layout's `panel` hidden; the tab shows Neovim | chat as it is split.
//   Others: `panel-body` shows that child and `panel` shows; Neovim is zoomed, hiding the chat.
// Asked by `flip.<view>` (keys, the tab bar, the leader) or shared `flip.request` = { view, at }.
// The panel can also change without flip (project-search keys, a space's remembered panel):
// every draw squares the active tab's zoom with what the panel shows (decide.js). Which tabs
// flip zoomed is shared `flip.zoomed` ({ tab: pane }), so a zoom the person made is left alone.
// The view is each tab's own: shared `flip.views` ({ tab: view }) keeps what each tab shows,
// and another tab coming up shows its own (Chat the first time). The Diff keeps each tab's
// diff itself (git-diff, which also fills a tab's first one).
// It draws nothing: the layout gives it a 0 px block.

import { View, div } from "gpui-kit";
import { spaces, panes, layout, run, shared, setShared, nextCommand, checking } from "herdr";
import { decide, viewFor, keep } from "./decide.js";

// view: right stack child. Files is not one: the file tree lives in the left sidebar (files()).
const VIEWS = { git: "changes", diff: "diff", search: "search" };
const REQUEST = "flip.request", ZOOMED = "flip.zoomed", TABS = "flip.views";

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// What the slot shows now: "chat" or a view (a stack child's id when it is none of VIEWS).
function current() {
  const root = layout(), panel = find(root, "panel"), body = find(root, "panel-body");
  if (!panel || !body) return null;
  return panel.hidden ? "chat" : Object.keys(VIEWS).find((v) => VIEWS[v] === body.active) ?? body.active;
}

export default class Flip extends View {
  init(_props, cx) {
    if (checking()) return;
    this.seen = shared(REQUEST)?.at ?? null; // one left from before this start is not asked again
    cx.spawn(async (cx) => {
      for (;;) { this.go(await nextCommand()); cx.notify(); }
    });
  }

  go(view) {
    if (view === "files") return this.files();
    if (!this.show(view)) return;
    this.settle(); // zoom now, not a frame later: no Neovim | chat | panel flash
    // After the zoom, which takes the keyboard.
    if (view === "search") run("project-search.open");
    if (view === "diff") run("git-diff.focus");
  }

  // The left sidebar flips between Spaces + Agents and the file tree (stack `sidebar-body`);
  // the right side and the chat stay as they are.
  files() {
    const tree = find(layout(), "sidebar-body")?.active === "sidebar-files";
    run("layout.show", { id: "sidebar" });
    run("layout.select", { stack: "sidebar-body", child: tree ? "sidebar-lists" : "sidebar-files" });
  }

  show(view) {
    if (view === "chat") run("layout.hide", { id: "panel" });
    else if (VIEWS[view]) { run("layout.select", { stack: "panel-body", child: VIEWS[view] }); run("layout.show", { id: "panel" }); }
    else return false;
    return true;
  }

  // Squares the active tab's zoom with the panel (decide.js), at once. Another tab first gets
  // its own view; the view it ends with is kept for it.
  settle() {
    const tab = spaces().find((s) => s.active)?.tabs.find((t) => t.active);
    if (!tab) return;
    const views = shared(TABS) ?? {};
    if (tab.id !== this.tab) {
      const want = viewFor(views, tab.id, this.tab === undefined);
      this.tab = tab.id;
      if (want && want !== current()) this.show(want);
    }
    const view = current();
    if (!view) return;
    const all = shared(ZOOMED) ?? {}, here = panes().filter((p) => p.tab === tab.id);
    const live = new Set(spaces().flatMap((s) => s.tabs.map((t) => t.id)));
    const d = decide(view, here, all[tab.id] ?? null);
    if (d) {
      if (d.hide) run("layout.hide", { id: "panel" });
      if (d.zoom) run("pane.zoom", { pane: d.zoom });
      const next = Object.fromEntries(Object.entries(all).filter(([id]) => live.has(id) && id !== tab.id));
      if (d.mine) next[tab.id] = d.mine;
      setShared(ZOOMED, next);
    }
    const now = d?.hide ? "chat" : view, kept = keep(views, live, tab.id, now);
    if (JSON.stringify(kept) !== JSON.stringify(views)) setShared(TABS, kept);
    // Even columns: one share for each pane the tab shows, one for the panel. Only when that
    // count changes, so a divider you drag stays where you left it.
    // ponytail: counts panes, not columns (Herdr gives no geometry); a split down counts as one more.
    const shown = now === "chat" ? 0 : d?.zoom || here.some((p) => p.zoomed) ? 1 : here.length;
    if (shown && shown !== this.columns) {
      run("layout.resize", { id: "main", weight: shown });
      run("layout.resize", { id: "panel", weight: 1 });
    }
    this.columns = shown;
  }

  render(cx) {
    // Commands aren't run inside the draw: a step later, one job at a time.
    if (!checking() && !this.busy) {
      const req = shared(REQUEST);
      let job = null;
      if (req?.at && req.at !== this.seen) { this.seen = req.at; job = () => this.go(req.view); }
      else job = () => this.settle();
      this.busy = true;
      cx.spawn(async () => { await null; try { job(); } finally { this.busy = false; } });
    }
    return div();
  }
}
