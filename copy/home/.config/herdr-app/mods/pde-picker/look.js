// One look for every centered pop-up, taken from the which-key menu (this mod): the terminal's
// font, a thin light border with rounded corners, the title on the top border, Kanagawa colors
// (keys blue, hints grey italic, title violet-grey) and a hint line at the bottom. Pop-up mods
// keep a copy as their own look.js (mods cannot import from another mod): change this one, then
// copy it over (leader, picker). They open with `"frame": "none"`, so this is the only frame.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { settings } from "herdr";

export const mono = () => String(settings().font_family ?? "JetBrainsMono Nerd Font");
export const ansi = (t, n, fallback) => t[`ansi${n}`] ?? fallback;

// "esc close": the key in blue, the word grey italic.
export const hint = (t, key, word) =>
  h_flex().gap(5).child(div().text_color(ansi(t, 4, t.accent)).child(key)).child(div().italic().text_color(ansi(t, 8, t.dim)).child(word));

// The box: title on its top border, body, then hints ([key, word] pairs). The root leaves room
// above the box for the title, which sits half outside it as which-key's does.
export function frame(t, { id, title, body, hints = [] }) {
  return v_flex().id(id).w_full().flex_none().pt(12).font_family(mono()).text_size(14).child(
    v_flex().relative().bg(t.background).border(1).border_color(t.foreground).rounded(8)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .child(div().absolute().top(-11).left(14).px(5).bg(t.background).font_bold().text_color(ansi(t, 13, t.dim)).child(title))
      .child(v_flex().pt(14).px(12).child(body))
      .child(h_flex().flex_none().gap(14).px(12).py(6).text_size(12).children(hints.map(([k, w]) => hint(t, k, w)))),
  );
}
