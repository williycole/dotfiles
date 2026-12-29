// Reports pi's state to the Herdr desktop app as OSC 7501 (idle / working / blocked), and which
// session it has open, by pid (~/.pi/agent/herdr-pids/<pid>.json, like Claude Code's
// sessions/<pid>.json), so the app's agent-resume mod reopens that session after Herdr restarts.
// Inside the Herdr TUI (HERDR_ENV=1) it stays silent: Herdr's own pi integration reports there.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const pidDir = `${homedir()}/.pi/agent/herdr-pids`;
const remember = (session: string | undefined): void => {
  const file = `${pidDir}/${process.pid}.json`;
  try {
    if (!session) return void rmSync(file, { force: true });
    mkdirSync(pidDir, { recursive: true });
    writeFileSync(file, JSON.stringify({ session }));
  } catch {} // only a restart's convenience: never in pi's way
};

type State = "idle" | "working" | "blocked" | "clear";
type Out = { isTTY?: boolean; write(sequence: string): unknown };

export function register(pi: ExtensionAPI, env: Record<string, string | undefined> = process.env, out: Out = process.stdout): void {
  if (env.HERDR_ENV === "1" || !out.isTTY) return;
  let root = false, active = false, busy = 0, blocked = 0;
  let last: State | undefined;

  const report = (state: State): void => {
    if (state === last) return;
    last = state;
    out.write(`\x1b]7501;state=${state}:app=pi\x1b\\`);
  };
  const publish = (): void => {
    if (root) report(blocked > 0 ? "blocked" : busy > 0 || active ? "working" : "idle");
  };
  const block = (on: boolean): void => {
    blocked = Math.max(0, blocked + (on ? 1 : -1));
    publish();
  };

  pi.on("session_start", (_event, ctx) => {
    if (ctx.mode !== "tui") return;
    root = true;
    remember(ctx.sessionManager.getSessionFile());
    active = ctx.isIdle() === false;
    publish();
  });
  pi.on("before_agent_start", () => { active = true; publish(); });
  pi.on("agent_start", () => { active = true; publish(); });
  pi.on("agent_settled", (_event, ctx) => {
    if (ctx.isIdle() !== true) return;
    active = false;
    publish();
  });
  // `custom` prompts include live inspectors that don't wait for an answer.
  pi.on("ui_prompt_start", (event) => { if (event.kind !== "custom") block(true); });
  pi.on("ui_prompt_end", (event) => { if (event.kind !== "custom") block(false); });
  pi.events.on("rpiv:ask-user:blocked", (v: any) => { if (typeof v?.active === "boolean") block(v.active); });
  pi.events.on("herdr:blocked", (v: any) => { if (v?.scope === "root" && typeof v.active === "boolean") block(v.active); });
  // Async subagents keep the session working after the main turn settles.
  pi.events.on("herdr:busy", (v: any) => {
    if (typeof v?.active !== "boolean") return;
    busy = Math.max(0, busy + (v.active ? 1 : -1));
    publish();
  });
  // agent-resume has read the session by now (every 10 s), and the next session_start writes it again.
  pi.on("session_shutdown", () => {
    if (root) { report("clear"); remember(undefined); }
    root = false;
  });
}

export default function herdrAppStatus(pi: ExtensionAPI): void {
  register(pi);
}
