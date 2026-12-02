// node --test mods/spaces-sidebar/jj.test.mjs — fixtures are real jj 0.46 output of jj.js's two reads.
import test from "node:test";
import assert from "node:assert/strict";
import { parse } from "./jj.js";

test("past a bookmark, ahead of origin, dirty", () => {
  assert.deepEqual(parse("false\tfalse\tfalse\tqo\t1\t", "main\t\t\nmain\torigin\t0\t1\n"),
    { name: "main", text: "main:: @qo", conflict: false, dirty: 1, ahead: 1, behind: 0 });
});

test("on two bookmarks, conflicted, behind origin", () => {
  assert.deepEqual(parse("true\tfalse\tfalse\tab\t3\tfeat wip\n", "feat\t\t\nfeat\torigin\t2\t0\nwip\t\t\n"),
    { name: "feat", text: "feat wip", conflict: true, dirty: 3, ahead: 0, behind: 2 });
});

test("no bookmark, empty and divergent @", () => {
  assert.deepEqual(parse("false\ttrue\ttrue\tsx\t0\t", ""),
    { name: "", text: "@sx??", conflict: false, dirty: null, ahead: 0, behind: 0 });
});
