// Ask: a question a terminal program asks on its bottom line ("send notes to claude before
// quitting? y send · n quit · esc cancel"), shown in the middle of the window like Neovim's confirm
// box. Its answer is that key, pressed in the program's terminal. `pde ask TERM LINE` writes the
// question to ~/.cache/pde/ask.json and opens this (mod.open ask); `ask.close` closes it when the
// question went away by itself (pde watch does both for Plannotator).
// The first choice is the default (Enter); Esc, or closing it any other way, answers esc if
// that's a choice.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { props, closeOverlay, theme, settings, home, readTextFile, hc, nextCommand, checking } from "herdr";

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export default class Ask extends View {
  init(_props, cx) {
    this.ask = null; // { terminal, question, choices: [{ key, label }] }
    this.done = false;
    this.handle = cx.focus_handle();
    this.handle.focus();
    if (checking()) return;
    cx.spawn(async (cx) => {
      this.ask = JSON.parse((await readTextFile(`${home()}/.cache/pde/ask.json`)) ?? "null");
      cx.notify();
    });
    cx.spawn(async () => {
      for (;;) if ((await nextCommand()) === "close") { this.done = true; closeOverlay(props().overlay); }
    });
  }

  answer(key) {
    if (this.done || !this.ask) return;
    this.done = true;
    hc(["keys", this.ask.terminal, key]);
    closeOverlay(props().overlay);
  }

  // Closed without an answer (Esc, which Herdr handles for dialogs): cancel, if it can be.
  async close() {
    if (!this.done && this.ask?.choices.some((c) => c.key === "esc")) await hc(["keys", this.ask.terminal, "esc"]);
  }

  key(e, cx) {
    const choices = this.ask?.choices ?? [];
    const k = e.key === "escape" ? "esc" : e.key === "enter" ? choices[0]?.key : e.key_char ?? e.key;
    if (!choices.some((c) => c.key === k)) return;
    cx.stop_propagation();
    this.answer(k);
  }

  render() {
    const t = theme();
    const mono = String(settings().font_family ?? "JetBrainsMono Nerd Font");
    const c = (n, fallback) => t[`ansi${n}`] ?? fallback;
    const { question = "", choices = [] } = this.ask ?? {};
    // Buttons the way Plannotator and the popup bar draw theirs: "Label (key)"; the default lit.
    const button = (ch, i) => div().id(`ask-${ch.key}`).px(10).py(2)
      .bg(i === 0 ? c(4, t.accent) : t.raised ?? t.surface).text_color(i === 0 ? t.background : t.foreground)
      .cursor_pointer().hover((s) => s.opacity(0.85)).on_click(() => this.answer(ch.key))
      .child(`${cap(ch.label)} (${ch.key})`);
    return div().id("ask").relative().pt(11).track_focus(this.handle).on_key_down((e, cx) => this.key(e, cx))
      .child(v_flex().min_w(420).max_w(720).gap(14).px(18).pt(16).pb(14)
        .bg(t.background).border(1).border_color(c(4, t.accent)).rounded(8).font_family(mono).text_size(14)
        .child(div().text_color(t.foreground).child(cap(question)))
        .child(h_flex().gap(10).justify_end().children(choices.map(button))))
      // The title on the top border, like Neovim's.
      .child(div().absolute().top(0).left(16).px(5).bg(t.background).font_family(mono).font_bold()
        .text_color(c(13, t.dim)).child("Confirm"));
  }
}
