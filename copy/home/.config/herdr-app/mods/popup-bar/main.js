// The title bar of a popup (mods/popup): what it shows, how to leave, a close button. Closing
// (✕, a click beside the popup, the same leader key) only hides it: the program keeps running.

import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { props, theme, closeOverlay, shared, setShared } from "herdr";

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
    // Plannotator (Review, Review doc, Comment on reply) can move to the browser: leader A, and
    // drafts carry over.
    const hint = (kind === "plannotator" ? "\u2303\u2423 A opens it in the browser \u00b7 " : "") + "q quits \u00b7 same key or \u2715 hides";
    return h_flex().size_full().px(12).gap(8).items_center().bg(t.surface).border_b(1).border_color(t.border).text_size(12)
      .child(div().font_semibold().text_color(t.foreground).child(title ?? ""))
      .child(div().flex_1())
      .child(div().text_color(t.dim).child(hint))
      .child(div().id("close").px(8).py(2).rounded(5).text_color(t.muted).cursor_pointer()
        .hover((s) => s.bg(t.hover).text_color(t.foreground))
        .on_click(() => closeOverlay(overlay))
        .child("✕"));
  }
}
