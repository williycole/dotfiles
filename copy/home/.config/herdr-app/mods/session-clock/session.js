// Work-session math, pure so `node session.test.mjs` can check it.
// State (all ms): { start, last, active, day, today }
//   start  when this session's first input happened
//   last   the newest input seen (input = now - HIDIdleTime)
//   active counted time this session; today: counted time on `day` (a toDateString key)

export const IDLE = 5 * 60e3;     // a gap between inputs longer than this is a pause: not counted
export const AWAY = 2 * 3600e3;   // a gap this long starts a new session
const JITTER = 1000;              // input times move a few ms between polls with no new input

const dayOf = (ms) => new Date(ms).toDateString();
const todayOn = (s, day) => (s?.day === day ? s.today : 0);

// One poll. Returns `s` itself when nothing changed, so the caller can skip the write.
export function tick(s, now, idleMs) {
  const input = now - idleMs, day = dayOf(input);
  if (!s?.start) return idleMs < IDLE ? { start: input, last: input, active: 0, day, today: 0 } : s;
  const gap = input - s.last;
  if (gap < JITTER) return s;
  if (gap >= AWAY) return { start: input, last: input, active: 0, day, today: todayOn(s, day) };
  // ponytail: a return after a pause starts counting at the next poll (up to 60 s missed),
  // since one sample can't tell when within the poll the person came back.
  const add = gap <= IDLE ? gap : 0;
  return { ...s, last: input, active: s.active + add, day, today: todayOn(s, day) + add };
}

export function reset(s, now) {
  const day = dayOf(now);
  return { start: now, last: now, active: 0, day, today: todayOn(s, day) };
}

export const todayTotal = (s, now) => todayOn(s, dayOf(now));

// 42m, 3h05m
export function span(ms) {
  const m = Math.floor((ms || 0) / 60e3);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}m`;
}

export function clock(ms) {
  const d = new Date(ms), pad = (n) => String(n).padStart(2, "0");
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return dayOf(ms) === dayOf(Date.now()) ? time : `${d.toDateString().slice(0, 3)} ${time}`;
}
