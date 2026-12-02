// Turns the inline diff (red/green) off or back on in every Neovim, then closes itself.
// The work is pde's (~/.local/bin/pde inline, ~/.config/nvim/lua/pde.lua).
import { View, div } from "gpui-kit";
import { exec, home, props, closeOverlay, checking } from "herdr";

export default class NvimDiff extends View {
  init(_props, cx) {
    if (checking()) return;
    cx.spawn(async () => {
      try {
        await exec(`${home()}/.local/bin/pde`, ["inline"]);
      } finally {
        closeOverlay(props().overlay);
      }
    });
  }

  render() {
    return div();
  }
}
