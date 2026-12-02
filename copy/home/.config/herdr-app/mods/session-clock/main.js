import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { checking, closeOverlay, exec, openOverlay, props, run, settings, setShared, shared, theme } from "herdr";
import { IDLE, tick, reset, todayTotal, span, clock } from "./session.js";

const MOD = "session-clock";
const KEY = "session-clock";   // shared state: the block writes it, the popup reads it live and resets it
const MONO = "Geist Mono";      // ships with Herdr; settings().font_family may name a font mods can't load

export default class SessionClock extends View {
  init(_props, cx) {
    const p = props() ?? {};
    this.block = p.statusBlock;   // the layout block's id, so the clock can size its own block
    this.overlay = p.overlay;
    if (p.overlay || checking()) return;
    // Polled whatever window().visible says: HIDIdleTime is system-wide, and a hidden or covered
    // Herdr usually means work in another app. Skipping those polls would turn it into a pause.
    cx.timer.every(60e3, (cx) => this.poll(cx));
    this.poll(cx);
  }

  poll(cx) {
    cx.spawn(async (cx) => {
      let idleMs;
      try {
        const r = await exec("ioreg", ["-r", "-c", "IOHIDSystem", "-d", "1"], { timeout: 10e3 });
        idleMs = Number(/"HIDIdleTime" = (\d+)/.exec(r.stdout)?.[1]) / 1e6;
      } catch { return; }
      if (!Number.isFinite(idleMs)) return;
      const s = shared(KEY), next = tick(s, Date.now(), idleMs);
      if (next !== s) setShared(KEY, next);   // re-renders every mod, this one included
      const idle = idleMs >= IDLE;
      if (idle !== this.idle) { this.idle = idle; cx.notify(); }
    });
  }

  // The label is in a mono font, so its width changes only at 1h and 10h.
  fit(size, cx) {
    const px = Math.ceil(size.width / (settings()?.zoom || 1)) + 6;
    if (!this.block || px === this.width) return;
    this.width = px;
    run("layout.resize", { id: this.block, px });
  }

  render() {
    const t = theme(), s = shared(KEY);
    return this.overlay ? this.popup(t, s) : this.bar(t, s);
  }

  bar(t, s) {
    const idle = this.idle || !s?.start;
    return h_flex().size_full().px(3).items_center().bg(t.chrome).border_t(1).border_color(t.border)
      .child(h_flex().id("session-clock").flex_none().h(22).px(6).gap(5).items_center().rounded(5)
        .on_size_change((size, cx) => this.fit(size, cx))
        .text_size(11.8).text_color(idle ? t.dim : t.muted).opacity(idle ? 0.6 : 1)
        .cursor_pointer().hover((h) => h.bg(t.hover).text_color(t.foreground))
        .tooltip(idle ? "Work session paused: idle over 5 min" : "Work session: click for details")
        .on_click(() => openOverlay({ mod: MOD, kind: "popup", width: 210, height: 142, props: { popup: true } }))
        .child("⏱").child(div().font_family(MONO).child(span(s?.active))));
  }

  popup(t, s) {
    const now = Date.now();
    const row = (label, value) => h_flex().h(22).px(6).justify_between().items_center()
      .child(div().text_color(t.muted).child(label))
      .child(div().font_family(MONO).text_color(t.foreground).child(value));
    return v_flex().size_full().p(6).gap(1).bg(t.popover).text_size(12.5)
      .child(div().px(6).py(3).text_size(11).font_semibold().text_color(t.muted).child("Work session"))
      .child(row("Started", s?.start ? clock(s.start) : "–"))
      .child(row("Active", span(s?.active)))
      .child(row("Today", span(todayTotal(s, now))))
      .child(h_flex().id("reset").mt(4).h(26).px(6).items_center().rounded(5).text_color(t.accent)
        .cursor_pointer().hover((h) => h.bg(t.hover))
        .tooltip("Start a new session now; today's total is kept")
        .on_click(() => { setShared(KEY, reset(shared(KEY), Date.now())); closeOverlay(this.overlay); })
        .child("Reset session"));
  }
}
