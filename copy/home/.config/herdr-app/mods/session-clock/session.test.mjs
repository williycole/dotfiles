import assert from "node:assert/strict";
import test from "node:test";
import { AWAY, tick, reset, todayTotal, span } from "./session.js";

const MIN = 60e3;
const at = (h, m = 0) => new Date(2026, 11, 1, h, m).getTime();   // local time, so day keys hold in any TZ

// Poll every minute from `from` for `minutes`; the last input was at `typedUntil` (Infinity: typing now).
function run(s, from, minutes, typedUntil) {
  for (let t = from; t <= from + minutes * MIN; t += MIN) s = tick(s, t, t - Math.min(t, typedUntil));
  return s;
}

test("no session until the first input; it starts at that input", () => {
  assert.equal(tick(null, at(9), 20 * MIN), null);
  const s = tick(null, at(9), 30e3);
  assert.equal(s.start, at(9) - 30e3);
  assert.equal(s.active, 0);
});

test("steady work counts minute by minute", () => {
  const s = run(null, at(9), 60, Infinity);
  assert.equal(s.active, 60 * MIN);
  assert.equal(span(s.active), "1h00m");
});

test("an idle stretch over 5 min pauses and is not counted, even the first 5 min", () => {
  let s = run(null, at(9), 30, at(9, 30));          // 30 min of work
  s = run(s, at(9, 31), 20, at(9, 30));              // 20 min away: idle grows, nothing new
  assert.equal(s.active, 30 * MIN);
  s = run(s, at(9, 52), 10, Infinity);              // back: the first poll after the pause adds 0
  assert.equal(s.active, 40 * MIN);
  assert.equal(s.start, at(9));                      // same session
});

test("a short gap (≤ 5 min) between inputs still counts", () => {
  let s = run(null, at(9), 10, at(9, 10));
  s = run(s, at(9, 11), 4, at(9, 10));               // reading, no input for 5 min
  s = tick(s, at(9, 15), 0);                         // types again
  assert.equal(s.active, 15 * MIN);
});

test("two hours away starts a new session; today keeps the earlier work", () => {
  let s = run(null, at(9), 60, at(10));
  s = tick(s, at(12, 30), 0);                        // back after 2.5 h (e.g. Herdr restarted, or hidden)
  assert.equal(s.start, at(12, 30));
  assert.equal(s.active, 0);
  assert.equal(todayTotal(s, at(12, 30)), 60 * MIN);
  assert.equal(tick(s, at(12, 30) + AWAY - 1, 0).start, at(12, 30));   // just under 2 h: same session
});

test("no new input returns the same state (no write)", () => {
  const s = run(null, at(9), 5, at(9, 5));
  assert.equal(tick(s, at(9, 7), 2 * MIN - 40), s);  // ms jitter between polls
});

test("reset starts a fresh session now and keeps today's total", () => {
  const s = reset(run(null, at(9), 30, Infinity), at(9, 31));
  assert.deepEqual([s.start, s.active, todayTotal(s, at(9, 31))], [at(9, 31), 0, 30 * MIN]);
});

test("today's total restarts after midnight", () => {
  let s = run(null, at(23, 30), 20, Infinity);
  assert.equal(todayTotal(s, at(23, 50)), 20 * MIN);
  s = run(s, at(23, 51), 20, Infinity);              // runs past midnight
  assert.equal(s.active, 41 * MIN);
  assert.equal(todayTotal(s, s.last), 12 * MIN);     // 00:00 to 00:11, the minute ending at midnight included
});

test("labels", () => {
  assert.deepEqual([0, 42 * MIN, 59.9 * MIN, 192 * MIN, 605 * MIN].map(span), ["0m", "42m", "59m", "3h12m", "10h05m"]);
});
