// node ~/.config/herdr-app/mods/file-explorer/treekeys.test.mjs
import assert from "node:assert/strict";
import { treeKey } from "./treekeys.js";

const tree = ["src", "src/a.js", "src/lib", "README.md"];
const dirs = new Set(["src", "src/lib"]), open = new Set(["src"]);
const at = (path, g) => ({ tree, path, isDir: (p) => dirs.has(p), isOpen: (p) => open.has(p), g });

assert.deepEqual(treeKey("j", at("src")), { to: "src/a.js" });
assert.deepEqual(treeKey("down", at("README.md")), { to: "README.md" }); // stays at the end
assert.deepEqual(treeKey("k", at("src")), { to: "src" });
assert.deepEqual(treeKey("j", at(null)), { to: "src" }); // no cursor yet: the first row
assert.deepEqual(treeKey("G", at("src")), { to: "README.md" });
assert.deepEqual(treeKey("g", at("README.md")), { g: true });
assert.deepEqual(treeKey("g", at("README.md", true)), { to: "src" });
assert.deepEqual(treeKey("l", at("src/lib")), { toggle: "src/lib" }); // closed folder: expand
assert.deepEqual(treeKey("l", at("src")), { to: "src/a.js" }); // open folder: into it
assert.deepEqual(treeKey("enter", at("src")), { toggle: "src" });
assert.deepEqual(treeKey("l", at("src/a.js")), { open: "src/a.js" });
assert.deepEqual(treeKey("right", at("README.md")), { open: "README.md" });
assert.deepEqual(treeKey("h", at("src")), { toggle: "src" }); // open folder: collapse
assert.deepEqual(treeKey("h", at("src/a.js")), { to: "src" }); // else: the parent
assert.deepEqual(treeKey("left", at("README.md")), { to: "README.md" }); // top level stays
assert.equal(treeKey("x", at("src")), null);
console.log("treekeys ok");
