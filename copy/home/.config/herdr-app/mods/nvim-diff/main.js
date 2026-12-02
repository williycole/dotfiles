// Turns the inline diff (red/green) off or back on in every Neovim, then closes itself.
// The work is nvim-follow's (~/.local/bin/nvim-follow, ~/.config/nvim/lua/follow.lua).
import { View, div } from "gpui-kit";
import { exec, home, props, closeOverlay, checking } from "herdr";

export default class NvimDiff extends View {
  init(_props, cx) {
    if (checking()) return;
    cx.spawn(async () => {
      try {
        await exec(`${home()}/.local/bin/nvim-follow`, ["--inline"]);
      } finally {
        closeOverlay(props().overlay);
      }
    });
  }

  render() {
    return div();
  }
}
