// One set of ctrl+h/j/k/l for Neovim splits and Herdr panes, like the TUI's
// smart-splits-backend-herdr. keys.json binds them to nav.left/down/up/right.
//
// - Focused terminal runs Vim/Neovim: the key goes into it. Neovim moves its own
//   splits and, at an edge, runs `herdr-app do pane.go`
//   (dotfiles nvim/lua/plugins/smart-splits-herdr-app.lua).
// - Anything else: pane.go. A terminal whose focus didn't move gets the key back,
//   so shell ctrl+l (clear), ctrl+h (backspace) and ctrl+j survive at the outer edge.
// - A mod pane (Changes, editor): just pane.go.
//
// Draws nothing. nextCommand() only reaches shown copies, so the layout keeps a
// 0px block for it: { "id": "nav-keys", "type": "block", "content": { "mod": "nav" }, "size": { "px": 0 } }
import { View, div } from "gpui-kit";
import { nextCommand, focused, terminals, run, hc, checking } from "herdr";

const KEYS = { left: "ctrl+h", down: "ctrl+j", up: "ctrl+k", right: "ctrl+l" };
// vi, vim, nvim, view, gvim, vimdiff, nvimdiff...: vim-tmux-navigator's matcher, as the TUI plugin uses.
const VIM = /^g?(view|l?n?vim?x?)(diff)?$/;

export default class Nav extends View {
  init(_props, cx) {
    if (checking()) return;
    cx.spawn(async (cx) => {
      for (;;) {
        const dir = await nextCommand();
        if (KEYS[dir]) await this.go(dir, cx);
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

  render() {
    return div();
  }
}
