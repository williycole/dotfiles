// Editor and chat: one at a time and full size by default, or both, side by side or stacked.
//   view.editor / view.chat  show that one (one at a time), or move the keyboard there.
//   view.cycle               one at a time > side by side > stacked > one at a time (leader S).
//   view.zen                 the status bar and sidebar go and the tab bar becomes an empty strip
//                            (macOS's window buttons sit there), the focused pane fills the tab,
//                            and `pde zen on` puts the window in macOS full screen and silences
//                            everything; again brings back what was showing (leader Z).
// A tab's Neovim is the editor and its agent the chat. One at a time is Herdr's pane zoom.
// Side by side and stacked put the chat back right of or below the editor (park + keep:
// Herdr can't turn a split around). Each tab keeps its own (shared `view.modes`, { tab: mode });
// a tab starts one at a time the first time it shows. Files, Git, Review and Search are
// popups (mods/popup), so nothing else shares the screen.
// It draws nothing: the layout gives it a 0 px block.

import { View, div } from "gpui-kit";
import { spaces, panes, focused, run, shared, setShared, nextCommand, checking, layout, exec, home, settings } from "herdr";

const MODES = "view.modes";
// while zen is on: { hid: blocks it hid, shown: margins it showed, tabs: the tab bar's height
// before, zoomed: the pane it zoomed }
const ZEN = "view.zen";
// Zen's macOS full screen and quiet (~/.local/bin/pde zen).
const pde = (to) => exec(`${home()}/.local/bin/pde`, ["zen", to]).catch((e) => console.log(`view: pde zen ${to}: ${e}`));
const CHROME = ["status-row", "sidebar"];
// Zen's margins, hidden blocks each side of the tab (layouts/pde.json), sized in px from the
// window so the tab is WIDE px wide (about 180 columns), or the window, if that's narrower.
// Weights (shares of the row) squeezed the tab to a sliver.
const PADS = ["zen-left", "zen-right"];
const WIDE = 1040;
const STRIP = 30; // px: room for the window buttons (the layout's traffic_lights), and a drag area

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}
const NEXT = { one: "side", side: "stacked", stacked: "one" };

function activeTab() {
  return spaces().find((s) => s.active)?.tabs.find((t) => t.active) ?? null;
}

// The tab's panes, its editor (Neovim) and its chat (the agent).
function pair(tab) {
  const here = panes().filter((p) => p.tab === tab && p.terminal);
  return {
    here,
    editor: here.find((p) => /vim/i.test(p.program?.key ?? "")),
    chat: here.find((p) => p.app || p.program?.agent),
  };
}

const modeOf = (tab) => (shared(MODES) ?? {})[tab] ?? "one";

function setMode(tab, mode) {
  const live = new Set(spaces().flatMap((s) => s.tabs.map((t) => t.id)));
  const kept = Object.fromEntries(Object.entries(shared(MODES) ?? {}).filter(([id]) => live.has(id)));
  setShared(MODES, { ...kept, [tab]: mode });
}

// Commands land on the next turn of the app's loop, not inside run().
const settle = (cx) => cx.sleep(0);

// Parking and keeping a terminal take a few turns: waits (up to a second and a half) for `done`.
async function until(cx, done) {
  for (let i = 0; i < 30 && !done(); i++) await cx.sleep(50);
  return done();
}
const hasPane = (terminal) => panes().some((p) => p.terminal === terminal);

export default class ViewMod extends View {
  init(_props, cx) {
    if (checking()) return;
    this.seen = new Set();
    cx.spawn(async (cx) => {
      for (;;) {
        const cmd = await nextCommand();
        try { await this.go(cmd, cx); } catch (e) { console.log(`view: ${cmd}: ${e}`); }
      }
    });
  }

  async go(cmd, cx) {
    if (cmd === "zen") return this.zen();
    const tab = activeTab();
    if (!tab) return;
    const { editor, chat } = pair(tab.id);
    if (cmd === "editor") return this.show(tab.id, editor, cx);
    if (cmd === "chat") return this.show(tab.id, chat, cx);
    if (cmd === "cycle") return this.cycle(tab.id, cx);
  }

  zen() {
    const was = shared(ZEN);
    if (was) {
      for (const id of was.hid ?? []) run("layout.show", { id });
      for (const id of was.shown ?? []) run("layout.hide", { id });
      if (was.tabs) run("layout.resize", { id: "tabs", px: was.tabs });
      if (was.zoomed && panes().some((p) => p.pane === was.zoomed && p.zoomed)) run("pane.zoom", { pane: was.zoomed });
      pde("off");
      return setShared(ZEN, null);
    }
    const root = layout(), tabs = find(root, "tabs");
    const hid = CHROME.filter((id) => { const n = find(root, id); return n && !n.hidden; });
    for (const id of hid) run("layout.hide", { id });
    // Empty margins each side (mods/zen-pad) put the tab in the middle, as Neovim's zen does.
    const z = Number(settings().zoom) || 1;
    const side = Math.round(((globalThis.window?.viewport_size?.()?.width ?? 0) / z - WIDE) / 2);
    const shown = side > 0 ? PADS.filter((id) => find(root, id)?.hidden) : [];
    for (const id of shown) { run("layout.resize", { id, px: side }); run("layout.show", { id }); }
    // The tab bar (tabs-names draws nothing in zen) keeps a strip: hidden, macOS's window buttons
    // would sit on the pane's title.
    const px = tabs && !tabs.hidden ? tabs.size?.px ?? null : null;
    if (px) run("layout.resize", { id: "tabs", px: STRIP });
    // The focused pane fills the tab (one at a time already has one that does).
    const tab = activeTab(), f = focused()?.pane;
    const here = tab ? panes().filter((p) => p.tab === tab.id) : [];
    const zoomed = f && here.length > 1 && !here.some((p) => p.zoomed) ? f : null;
    if (zoomed) run("pane.zoom", { pane: zoomed });
    setShared(ZEN, { hid, shown, tabs: px, zoomed });
    pde("on");
  }

  // Shows `target`: one at a time, it's the one zoomed; otherwise it just takes the keyboard.
  async show(tab, target, cx) {
    if (!target) return;
    run("pane.focus", { pane: target.pane });
    if (modeOf(tab) !== "one") return;
    await settle(cx);
    await this.zoom(tab, target.pane, cx);
  }

  // Leaves only `pane` zoomed in `tab`.
  async zoom(tab, pane, cx) {
    const zoomed = pair(tab).here.find((p) => p.zoomed);
    if (zoomed?.pane === pane) return;
    if (zoomed) { run("pane.zoom", { pane: zoomed.pane }); await settle(cx); } // all shown again
    run("pane.zoom", { pane });
  }

  async cycle(tab, cx) {
    const { here, editor, chat } = pair(tab);
    if (!editor || !chat) return;
    const zoomed = here.find((p) => p.zoomed);
    const now = zoomed ? "one" : modeOf(tab) === "stacked" ? "stacked" : "side";
    const next = NEXT[now];
    setMode(tab, next);
    if (next === "one") {
      const f = focused()?.pane;
      return this.zoom(tab, f === editor.pane ? editor.pane : chat.pane, cx);
    }
    const back = focused()?.pane === editor.pane ? "editor" : "chat";
    if (zoomed) { run("pane.zoom", { pane: zoomed.pane }); await settle(cx); }
    // The chat leaves its pane (it keeps running) and comes back beside or below the editor,
    // which has to have the keyboard first: keep places it next to the focused pane.
    run("terminal.park", { terminal: chat.terminal });
    await until(cx, () => !hasPane(chat.terminal));
    run("pane.focus", { pane: editor.pane });
    await until(cx, () => focused()?.pane === editor.pane);
    run("terminal.keep", { terminal: chat.terminal, place: next === "side" ? "right" : "down" });
    if (!(await until(cx, () => hasPane(chat.terminal)))) console.log(`view: ${chat.terminal} did not come back`);
    const after = pair(tab);
    const to = back === "editor" ? after.editor : after.chat;
    if (to) run("pane.focus", { pane: to.pane });
  }

  // A tab with an editor and a chat starts one at a time the first time it shows.
  render(cx) {
    const tab = !checking() && activeTab();
    if (tab && !this.seen.has(tab.id)) {
      this.seen.add(tab.id);
      const { here, editor, chat } = pair(tab.id);
      if (editor && chat && modeOf(tab.id) === "one" && !here.some((p) => p.zoomed)) {
        const f = focused()?.pane;
        cx.spawn(async (cx) => { await null; await this.zoom(tab.id, f === editor.pane ? editor.pane : chat.pane, cx); });
      }
    }
    return div();
  }
}
