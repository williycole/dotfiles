// One set of ctrl+h/j/k/l for Neovim splits and Herdr panes, like the TUI's
// smart-splits-backend-herdr. keys.json binds them to nav.left/down/up/right.
//
// - Focused terminal runs Vim/Neovim: the key goes into it. Neovim moves its own
//   splits and, at an edge, runs `herdr-app do pane.go`
//   (dotfiles nvim/lua/plugins/smart-splits-herdr-app.lua).
// - Anything else: pane.go. A terminal whose focus didn't move gets the key back,
//   so shell ctrl+l (clear), ctrl+h (backspace) and ctrl+j survive at the outer edge.
// - A mod pane (Changes, editor): just pane.go.
// - Plannotator's review (the Review popup): ctrl+h / ctrl+l move between its Files tree, diff
//   and notes column (its own keys f, tab, esc), by which one its footer says has the keyboard.
//
// Draws nothing. nextCommand() only reaches shown copies, so the layout keeps a
// 0px block for it: { "id": "nav-keys", "type": "block", "content": { "mod": "nav" }, "size": { "px": 0 } }
import { View, div } from "gpui-kit";
import { nextCommand, focused, terminals, run, hc, checking } from "herdr";

const KEYS = { left: "ctrl+h", down: "ctrl+j", up: "ctrl+k", right: "ctrl+l" };
// vi, vim, nvim, view, gvim, vimdiff, nvimdiff...: vim-tmux-navigator's matcher, as the TUI plugin uses.
const VIM = /^g?(view|l?n?vim?x?)(diff)?$/;
const PLANNOTATOR = /plannotator|^annotate-/i;
// Its footer, per pane: Files "esc diff", notes "tab diff", else the diff ("v select").
const REVIEW = { left: { diff: "f", notes: "tab" }, right: { files: "esc", diff: "tab" } };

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
    const info = term && terminals().find((t) => t.address === term);
    const program = info?.program;
    if (info && PLANNOTATOR.test([program?.key, program?.name, info.app, info.name].join(" "))) return this.review(term, dir);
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

  // hc presses keys only after ~3 s without your own typing there, so this can lag right after
  // you moved around in the review.
  async review(term, dir) {
    const screen = (await hc(["read", term])).stdout ?? "";
    if (/esc cancels|esc clears/.test(screen)) return hc(["keys", term, KEYS[dir]]); // writing a note
    const foot = screen.trimEnd().split("\n").pop() ?? "";
    const at = /esc diff/.test(foot) ? "files" : /tab diff/.test(foot) ? "notes" : "diff";
    const key = REVIEW[dir]?.[at];
    if (key) hc(["keys", term, key]);
  }

  render() {
    return div();
  }
}
