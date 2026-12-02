// Opens Google Calendar in its own small Chrome window, then closes itself.
// Installed as a Chrome app (Chrome menu → Cast, save and share → Install page as app),
// it reuses that window; otherwise each press opens a new app window.
import { View, div } from "gpui-kit";
import { exec, home, props, closeOverlay, checking } from "herdr";

const URL = "https://calendar.google.com";

export default class GCal extends View {
  init(_props, cx) {
    if (checking()) return;
    cx.spawn(async () => {
      try {
        const app = `${home()}/Applications/Chrome Apps.localized/Google Calendar.app`;
        const installed = (await exec("test", ["-d", app])).code === 0;
        await exec("open", installed ? ["-a", app] : ["-na", "Google Chrome", "--args", `--app=${URL}`, "--window-size=1100,800"]);
      } finally {
        closeOverlay(props().overlay);
      }
    });
  }

  render() {
    return div();
  }
}
