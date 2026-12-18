// Zen's side margins (mods/view): layouts/pde.json has one hidden block each side of the tab
// (zen-left, zen-right); zen shows them, so the tab sits in the middle, as Neovim's zen does.
// It draws nothing, and has no size of its own: a full-size div made each margin ask for the
// whole row, which squeezed the tab to a sliver. Empty, the layout's weights decide.

import { View, div } from "gpui-kit";

export default class ZenPad extends View {
  render() {
    return div();
  }
}
