// The tree's keys, Neovim's way (LazyVim's explorer) beside the arrows. Pure: main.js does it.
//   j/k ↓/↑ move · l/→ expand a folder, then into it; open a file · Enter: toggle a folder,
//   open a file · h/← collapse, else to the parent folder · gg/G top/bottom.
// `key`: e.key, with "G" for shift+g. `tree`: the rows' paths in order. `path`: the cursor's
// row. `isDir`, `isOpen`: what a row is. `g`: the key before was a lone g.
// Answers what to do: { to: a row to put the cursor on, toggle: a folder, open: a file,
// g: a first g, waiting for the second }, or null: not a key of the tree.
const parent = (p) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "");

export function treeKey(key, { tree, path, isDir, isOpen, g = false }) {
  const at = tree.indexOf(path), row = (i) => ({ to: tree[Math.max(0, Math.min(tree.length - 1, i))] });
  if (key === "j" || key === "down") return row(at + 1);
  if (key === "k" || key === "up") return row(at - 1);
  if (key === "G") return row(tree.length - 1);
  if (key === "g") return g ? row(0) : { g: true };
  if (!path) return null;
  if (key === "h" || key === "left") return isOpen(path) ? { toggle: path } : { to: parent(path) || path };
  if (key === "l" || key === "right" || key === "enter") {
    if (!isDir(path)) return { open: path };
    if (key === "enter" || !isOpen(path)) return { toggle: path };
    return parent(tree[at + 1] ?? "") === path ? { to: tree[at + 1] } : {};
  }
  return null;
}
