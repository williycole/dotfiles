import assert from "node:assert/strict";
import { decide, viewFor, keep } from "./decide.js";

const nvim = (zoomed = false) => ({ pane: "n", zoomed, program: { key: "nvim" } });
const chat = (zoomed = false) => ({ pane: "c", zoomed, program: { key: "claude" } });

assert.equal(decide("chat", [nvim(), chat()], null), null);
assert.deepEqual(decide("files", [nvim(), chat()], null), { zoom: "n", mine: "n" });
assert.equal(decide("git", [nvim(true), chat()], "n"), null);
assert.deepEqual(decide("git", [nvim(true), chat()], null), { mine: "n" }); // a zoom the person made is adopted
assert.deepEqual(decide("files", [nvim(), chat(true)], "n"), { hide: true, zoom: "c", mine: null }); // agent focused
assert.deepEqual(decide("files", [nvim(), chat()], "n"), { hide: true, zoom: null, mine: null }); // unzoomed by hand
assert.deepEqual(decide("files", [nvim(), chat(true)], null), { zoom: "n", mine: "n" });
assert.deepEqual(decide("chat", [nvim(true), chat()], "n"), { zoom: "n", mine: null });
assert.equal(decide("chat", [nvim(true), chat()], null), null); // the person's own zoom stays
assert.equal(decide("files", [nvim()], null), null);
assert.deepEqual(decide("files", [chat()], "n"), { mine: null });
// Per tab: a tab shows its own view, Chat when it has none; closed tabs are forgotten.
assert.equal(viewFor({ a: "diff" }, "a", false), "diff");
assert.equal(viewFor({ a: "diff" }, "b", false), "chat");
assert.equal(viewFor({}, "b", true), null); // first draw: what shows stays
assert.deepEqual(keep({ a: "diff", gone: "git" }, new Set(["a", "b"]), "b", "files"), { a: "diff", b: "files" });
assert.deepEqual(keep({ a: "diff" }, new Set(["a"]), "a", "chat"), { a: "chat" });
console.log("decide: ok");
