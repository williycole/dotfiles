// The title bar of a popup (mods/popup), drawn like Plannotator's own header (terminal font,
// "Label (key)" buttons): what it shows, Send / Approve and Browser for Plannotator, and Hide.
// Hiding (Hide, a click beside the popup, the same key again) keeps the program running.

import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { props, theme, closeOverlay, shared, setShared, run, settings } from "herdr";

const OPEN = "popup.open";

export default class PopupBar extends View {
  async close() {
    const { kind, overlay } = props() ?? {};
    const open = { ...(shared(OPEN) ?? {}) };
    if (open[kind] === overlay) {
      delete open[kind];
      setShared(OPEN, open);
    }
  }

  render() {
    const t = theme();
    const { title, overlay, kind } = props() ?? {};
    const mono = String(settings().font_family ?? "JetBrainsMono Nerd Font");
    const c = (n, fallback) => t[`ansi${n}`] ?? fallback;
    // A button the way Plannotator draws its own: "Label (key)" on a raised box, terminal font.
    const button = (id, label, key, color, click) => div().id(id).px(8).py(1).bg(t.raised ?? t.surface).text_color(color)
      .cursor_pointer().hover((s) => s.bg(t.hover)).on_click(click).child(`${label} (${key})`);
    return h_flex().size_full().px(14).gap(10).items_center().bg(t.background).font_family(mono).text_size(14)
      .child(div().text_color(c(14, t.accent)).child(title ?? ""))
      .child(div().flex_1())
      .when(kind === "plannotator", (el) => el
        .child(button("submit", "Send / Approve", "\u2303\u2423 \u21a9", t.foreground, () => run("popup.submit")))
        .child(button("browser", "Browser", "\u2303\u2423 r A", c(14, t.accent), () => run("popup.browser"))))
      .child(button("close", "Hide", "\u2715", c(8, t.dim), () => closeOverlay(overlay)));
  }
}
