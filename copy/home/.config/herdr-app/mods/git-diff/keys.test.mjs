// node mods/git-diff/keys.test.mjs
import assert from "node:assert/strict";
import { keyName, target } from "./keys.js";

const key = (key, mods = {}) => ({ key, modifiers: { shift: false, control: false, alt: false, platform: false, function: false, ...mods } });

assert.equal(keyName(key("j")), "line-down");
assert.equal(keyName(key("k")), "line-up");
assert.equal(keyName(key("j", { shift: true })), "next");
assert.equal(keyName(key("K", { shift: true })), "prev");
assert.equal(keyName(key("down")), "next");
assert.equal(keyName(key("up")), "prev");
assert.equal(keyName(key("d", { control: true })), "half-down");
assert.equal(keyName(key("u", { control: true })), "half-up");
assert.equal(keyName(key("g")), "g");
assert.equal(keyName(key("g"), true), "top");
assert.equal(keyName(key("G", { shift: true })), "bottom");
assert.equal(keyName(key("v", { shift: true })), "viewed"); // V
assert.equal(keyName(key("s")), "mode");
assert.equal(keyName(key("j", { control: true })), null); // ctrl-hjkl is nav's
assert.equal(keyName(key("j", { platform: true })), null);
assert.equal(keyName(key("x")), null);

// 100 rows, 10 in view (5 above and below the middle).
assert.equal(target(4.5, 3, 100, 5), 8);
assert.equal(target(20, -3, 100, 5), 17);
assert.equal(target(6, -3, 100, 5), 5); // not above the first row
assert.equal(target(90, 5, 100, 5), 95); // not past the last
assert.equal(target(2, 3, 4, 5), 3); // all in view: a row that is there
console.log("keys: ok");
