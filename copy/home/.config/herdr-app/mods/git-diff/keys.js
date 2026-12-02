// The diff's keys, and where a key moves the diff to. No herdr imports, so `node
// keys.test.mjs` runs it.
//   j/k a few rows, ctrl-d/ctrl-u half the view, gg/G the top/bottom, J/K or ↓/↑ the next and
//   the previous file, V viewed, S side by side or not, W the whole file, O the editor, F files.

const KEYS = {
  j: "line-down", k: "line-up", "ctrl-d": "half-down", "ctrl-u": "half-up", "shift-g": "bottom",
  "shift-j": "next", "shift-k": "prev", down: "next", up: "prev",
  v: "viewed", s: "mode", w: "whole", o: "edit", f: "files",
};

// How far each move goes: [rows, share of the view].
export const MOVES = { "line-down": [3, 0], "line-up": [-3, 0], "half-down": [0, 0.5], "half-up": [0, -0.5] };

// The command a key down (`e`: { key, modifiers }) asks for, "g" for the first g of gg, or
// null. `g`: a g came just before.
export function keyName(e, g) {
  const m = e.modifiers ?? {};
  if (m.alt || m.platform || m.function) return null;
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key, shift = m.shift || key !== e.key;
  if (key === "g" && !m.control && !shift) return g ? "top" : "g";
  const chord = (m.control ? "ctrl-" : "") + (shift ? "shift-" : "") + key;
  // V, S, W, O and F work with shift too, as they did.
  return KEYS[chord] ?? (m.control ? null : KEYS[key] ?? null);
}

// The row to put in the middle of the view to move the diff `by` rows from the one there now
// (`middle`), among `count` rows with `half` a view's height of them above and below it: kept
// where the view starts at the first row at most and ends at the last.
export function target(middle, by, count, half) {
  const low = Math.max(0, half - 0.5), high = Math.max(low, count - half - 0.5);
  return Math.max(0, Math.min(count - 1, Math.round(Math.min(high, Math.max(low, middle + by)))));
}
