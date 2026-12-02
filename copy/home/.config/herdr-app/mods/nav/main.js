// One set of ctrl+h/j/k/l for Neovim splits and Herdr panes, like the TUI's
// smart-splits-backend-herdr. keys.json binds them to nav.left/down/up/right.
//
// - Focused terminal runs Vim/Neovim: the key goes into it. Neovim moves its own
//   splits and, at an edge, runs `herdr-app do pane.go`
//   (dotfiles nvim/lua/plugins/smart-splits-herdr-app.lua).
// - Anything else: pane.go. A terminal whose focus didn't move gets the key back,
//   so shell ctrl+l (clear), ctrl+h (backspace) and ctrl+j survive at the outer edge.
// - A mod pane (Files, Changes, editor): just pane.go.
// - A panel mod block (PANELS: the right column's Files, Search, Git, Diff) holding the
//   keyboard: focused() doesn't say so, it still names the tab's pane (Neovim), and nav.left
//   would type ctrl+h into that Neovim. So the same keys are bound again under each panel's
//   key context (`mod == <name>`), deeper than keys.json's layout section, so they win there,
//   and come back as panel-<dir>: pane.go from the panel, then (left) the tab's pane takes the
//   keyboard if pane.go didn't move it (a mod without "focusable": pane.go starts at Neovim).
//
// Draws nothing. nextCommand() only reaches shown copies, so the layout keeps a
// 0px block for it: { "id": "nav-keys", "type": "block", "content": { "mod": "nav" }, "size": { "px": 0 } }
import { View, div } from "gpui-kit";
import { nextCommand, focused, terminals, run, hc, checking, keys } from "herdr";

const KEYS = { left: "ctrl+h", down: "ctrl+j", up: "ctrl+k", right: "ctrl+l" };
// vi, vim, nvim, view, gvim, vimdiff, nvimdiff...: vim-tmux-navigator's matcher, as the TUI plugin uses.
const VIM = /^g?(view|l?n?vim?x?)(diff)?$/;
// The flip slot's panels. `> Input`: Search's fields, which would keep ctrl+h/k for themselves.
const PANELS = ["file-explorer", "project-search", "project-search > Input", "git-panel", "git-diff"];

// The keymap is the app's and Herdr drops script bindings when keys.json changes: bound again
// whenever keys() reads differently (as fieldkeys.js in project-search does).
let bound = null;
function bind(cx) {
  const sign = JSON.stringify(keys() ?? []);
  if (sign === bound) return;
  bound = sign;
  // Whatever keys.json binds to nav.<dir>, so a rebinding there carries over.
  const list = (keys() ?? []).filter((k) => KEYS[k.action?.replace(/^nav\./, "")] && !k.keys.includes(" "))
    .flatMap((k) => PANELS.map((mod) => ({ keystroke: k.keys, action: k.action.replace(/^nav\./, "nav.panel-"), context: `mod == ${mod}` })));
  try { if (list.length) cx.bind_keys(list); }
  catch (e) { console.log(`nav: panel keys not bound: ${e}`); }
}

export default class Nav extends View {
  init(_props, cx) {
    if (checking()) return;
    bind(cx);
    cx.spawn(async (cx) => {
      for (;;) {
        const dir = await nextCommand();
        if (KEYS[dir]) await this.go(dir, cx);
        const out = String(dir).startsWith("panel-") && dir.slice(6);
        if (KEYS[out]) await this.leave(out, cx);
      }
    });
  }

  async go(dir, cx) {
    const f = focused();
    const term = f?.shown ?? f?.terminal ?? null;
    const program = term && terminals().find((t) => t.address === term)?.program;
    if (program && (VIM.test(program.key) || VIM.test(program.name.toLowerCase()))) {
      hc(["keys", term, KEYS[dir]]);
      return;
    }
    try { run("pane.go", { direction: dir }); } catch { /* nothing that way */ }
    if (!term) return;
    // pane.go lands on the next turn of the app's loop, not inside run().
    await cx.sleep(0);
    const now = focused();
    if (now?.pane === f.pane && (now?.shown ?? now?.terminal) === term) hc(["keys", term, KEYS[dir]]);
  }

  // From a panel: never a key into a terminal.
  async leave(dir, cx) {
    try { run("pane.go", { direction: dir }); } catch { /* nothing that way */ }
    if (dir !== "left") return;
    await cx.sleep(0);
    const pane = focused()?.pane;
    if (pane) run("pane.focus", { pane });
  }

  render(cx) {
    if (!checking() && JSON.stringify(keys() ?? []) !== bound) cx.spawn(async (cx) => { await null; bind(cx); });
    return div();
  }
}
