// In a tab with Neovim, files open there instead of in the built-in editor
// (~/.local/bin/nvim-follow --edit, ~/.config/nvim/lua/follow.lua). The same file is copied
// into every mod that opens files: file-explorer, go-to-file, project-search, git-diff,
// editor-links.
import { panes, exec, home, run } from "herdr";

// Pictures and documents keep the built-in editor's preview: Neovim can't show them.
const PREVIEW = /\.(png|jpe?g|gif|webp|bmp|ico|tiff?|pdf)$/i;

// The tab's Neovim pane for `path`, or null. Only on this computer: `on` is the space's machine.
export function neovim(tab, on, path = "") {
  if (on || PREVIEW.test(path)) return null;
  return panes().find((p) => p.tab === tab && p.terminal && /vim/i.test(p.program?.key ?? p.program?.name ?? "")) ?? null;
}

// Opens `path` at `line` (0: where Neovim is) in `pane`'s Neovim. Resolves false when that
// Neovim can't be reached (one started before this), so the caller opens its own editor.
export async function openInNeovim(pane, path, line, focus) {
  if (focus) run("pane.focus", { pane: pane.pane });
  try {
    const r = await exec(`${home()}/.local/bin/nvim-follow`, ["--edit", pane.terminal, path, String(line || 0)], { timeout: 5000 });
    return r.code === 0;
  } catch {
    return false;
  }
}
