// Popups: Review, Git, Files and Search open big and centered over the tab (leader r a, j, f, /;
// `popup.<kind>` from keys.json or the CLI). Review doc (leader r d) and Comment on reply (r M) are
// Plannotator too: one Plannotator a tab, so the three share one popup and show whichever is open. Each is a terminal program `pde open` starts for
// this tab, or finds still running: hiding a popup (✕, a click beside it, the same key again)
// keeps its place; quitting the program (q) ends it. `popup.changed` (leader r o) opens every
// changed file in the tab's Neovim. pde lives in the dotfiles (~/.local/bin/pde).
// It draws nothing: the layout gives it a 0 px block.

import { View, div } from "gpui-kit";
import { panes, focused, exec, openOverlay, closeOverlay, notify, nextCommand, checking, home, shared, setShared } from "herdr";

const TITLES = { review: "Review", doc: "Review doc", last: "Comment on reply", git: "Git", files: "Files", search: "Search", "inbox-tui": "Inbox", md: "Preview" };
const PLANNOTATOR = new Set(["review", "doc", "last"]);
const OPEN = "popup.open"; // { kind: overlay id } while shown; popup-bar clears its own on close

// The tab's agent and Neovim terminals ("-" when there is none) and its folder.
function context() {
  const f = focused() ?? {};
  const tab = panes().filter((p) => p.tab === f.tab && p.terminal);
  const agent = tab.find((p) => p.app || p.program?.agent);
  const nvim = tab.find((p) => /vim/i.test(p.program?.key ?? ""));
  return { agent: agent?.terminal ?? "-", nvim: nvim?.terminal ?? "-", dir: agent?.cwd ?? nvim?.cwd ?? f.cwd ?? home() };
}

async function pde(args) {
  const r = await exec("pde", args, { timeout: 60000 });
  if (r.code) throw new Error(r.stderr.trim() || r.stdout.trim() || `pde ${args[0]} failed`);
  return r.stdout.trim();
}

export default class Popup extends View {
  init(_props, cx) {
    if (checking()) return;
    cx.spawn(async () => {
      for (;;) {
        const kind = await nextCommand();
        this.go(kind).catch((e) => notify({ title: TITLES[kind] ?? "Popup", body: String(e?.message ?? e), level: "error" }));
      }
    });
  }

  async go(kind) {
    const c = context();
    if (kind === "changed") return pde(["open-changed", c.nvim, c.agent, c.dir]);
    // The Plannotator popup's one button (the bar's button, leader ↩): with notes it sends them
    // (the watcher then finishes the round and quits), with none it approves. Only while it shows.
    // The same review in the browser (leader r A, the bar's Browser button): hides this one.
    if (kind === "browser") {
      await pde(["browser", c.agent, c.dir]);
      const shown = (shared(OPEN) ?? {}).plannotator;
      return shown && closeOverlay(shown);
    }
    if (kind === "submit") {
      const shown = (shared(OPEN) ?? {}).plannotator;
      if (!shown) return;
      // Sending waits until you've stopped typing in the review for ~3 s (hc's rule), so say so.
      const [result, send] = (await pde(["submit", c.agent])).split(" ");
      if (result === "sent") return notify({ title: "Sending notes", body: `To ${c.agent}, once you pause typing in the review.` });
      closeOverlay(shown);
      if (!send) return notify({ title: "Approved", body: `${c.agent} got it.` }); // it was waiting (pde request)
      notify({ title: "Approval on its way", body: `To ${c.agent}, in a few seconds.` });
      // hc holds it while the agent's chat box looks mid-message, up to 60 s after your last key.
      const r = await exec("hc", ["wait", send, "--json", "--timeout", "600"], { timeout: 610000 });
      const w = JSON.parse(r.stdout || "{}");
      if (!w.ended) return notify({ title: "Approval still waiting", body: `${c.agent} hasn't got it after 10 min. hc read ${send} shows why.`, level: "error" });
      exec("hc", ["rm", send]);
      if (w.exit_code) return notify({ title: "Approval not delivered", body: `${c.agent} may be waiting on a question. Tell it yourself.`, level: "error" });
      return notify({ title: "Approved", body: `${c.agent} got it.` });
    }
    // An agent waiting on your review (pde request): it opens here in its tab; elsewhere, a note
    // that goes there. ponytail: every waiting agent's note shows again on each new request.
    if (kind === "request") {
      const waiting = (await pde(["requests"])).split("\n").filter(Boolean);
      if (waiting.includes(c.agent)) return (shared(OPEN) ?? {}).plannotator || this.go("review");
      for (const a of waiting) notify({ title: "Review requested", body: `${a} is waiting on your review. Click to go there, then open Review.`, action: { name: "pane.focus", args: { terminal: a } } });
      return;
    }
    if (!TITLES[kind]) return;
    const slot = PLANNOTATOR.has(kind) ? "plannotator" : kind;
    const open = shared(OPEN) ?? {};
    if (open[slot]) return closeOverlay(open[slot]); // the same key again hides it
    const [terminal, shows = kind] = (await pde(["open", kind, c.nvim, c.agent, c.dir])).split(" ");
    if (!terminal) throw new Error("nothing started");
    if (shows !== kind) notify({ title: TITLES[shows] ?? "Plannotator", body: `Plannotator is already open in this tab. q there ends it, then try ${TITLES[kind]} again.` });
    const id = openOverlay({
      kind: "dialog", width: 0.96, height: 0.94,
      // Buttons up top, drawn like the program's own; its keys stay in its own footer.
      layout: { type: "column", children: [
        { type: "block", size: { px: 30 }, content: { mod: "popup-bar", props: { title: TITLES[shows] ?? TITLES[kind], kind: slot } } },
        { type: "block", content: { terminal } },
      ] },
    });
    setShared(OPEN, { ...(shared(OPEN) ?? {}), [slot]: id }); // a dialog takes the keyboard itself
  }

  render() {
    return div();
  }
}
