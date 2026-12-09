// Brings agents back after a reboot or a herdr-core crash.
//
// Herdr recovers a lost kept terminal as a fresh shell in its last folder: same
// address, new shell pid, and its program is never run again. So every 10 s this
// records, per terminal, the shell's pid and the command that resumes what runs
// in it (state.json). On start it keeps the last saved record as "pending":
// - terminal back with a different shell pid and nothing running in it: it came
//   back from a loss, so type the resume command into it (`hc send`);
// - same shell pid: the person quit the program on purpose, forget it.
// Pending entries whose terminal never shows up expire after 2 minutes.
//
// Draws nothing. A mod only runs while its block is in the shown layout, so the
// pde layout keeps a 0px block for it, like nav.
import { View, div } from "gpui-kit";
import { exec, hc, home, appHome, readTextFile, writeTextFile, checking } from "herdr";
import * as fs from "fs/promises";

const SHELLS = /^-?(zsh|bash|fish|sh)$/;
const CLAUDE_DIRS = [".claude-work", ".claude-personal", ".claude"];
const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

// The shell line that brings `fg` (hc get's foreground) back, or null.
async function resumeCommand(fg) {
  const name = fg.name.split("/").pop();
  const cd = `cd ${q(fg.cwd)} && `;
  if (name === "claude") {
    // Claude Code writes ~/<config dir>/sessions/<pid>.json with its session id.
    // ponytail: original flags dropped; add them back if a pane needs them.
    for (const dir of CLAUDE_DIRS) {
      const text = await readTextFile(`${home()}/${dir}/sessions/${fg.pid}.json`).catch(() => null);
      const id = text && JSON.parse(text).sessionId;
      if (id) return `${cd}CLAUDE_CONFIG_DIR=${q(`${home()}/${dir}`)} claude --resume ${id}`;
    }
    return `${cd}claude --continue`;
  }
  // ponytail: pi has no pid -> session map; --continue takes that folder's last session.
  if (name === "pi") return `${cd}pi --continue`;
  if (/^n?vim$/.test(name)) return cd + fg.argv.map(q).join(" ");
  return null;
}

export default class AgentResume extends View {
  init(_props, cx) {
    if (checking()) return;
    this.dir = `${appHome()}/data/agent-resume`;
    this.file = `${this.dir}/state.json`;
    this.busy = true;
    cx.spawn(async () => {
      await fs.mkdir(this.dir, { recursive: true }).catch(() => {});
      this.text = await readTextFile(this.file).catch(() => null);
      this.pending = this.text ? JSON.parse(this.text) : {};
      this.until = Date.now() + 120_000;
      this.busy = false;
    });
    cx.timer.every(10_000, (cx) => {
      if (this.busy) return;
      this.busy = true;
      cx.spawn(async () => {
        try { await this.tick(); } catch (e) { console.log("agent-resume:", e); }
        this.busy = false;
      });
    });
  }

  async tick() {
    const { terminals } = JSON.parse((await hc(["ls", "--json"])).stdout);
    const next = {};
    for (const { address } of terminals) {
      const t = JSON.parse((await hc(["get", address])).stdout);
      if (t.state !== "live" || !t.keep) continue;
      const fg = t.foreground && !SHELLS.test(t.foreground.name.split("/").pop()) ? t.foreground : null;
      const old = this.pending[address];
      delete this.pending[address];
      if (old && !fg && old.shell !== t.pid) {
        await hc(["send", address, old.cmd]);
        continue;
      }
      const cmd = fg && (await resumeCommand(fg));
      if (cmd) next[address] = { shell: t.pid, cmd };
    }
    if (Date.now() > this.until) this.pending = {};
    const text = JSON.stringify({ ...this.pending, ...next }, null, 1);
    if (text !== this.text) {
      await writeTextFile(this.file, text, this.text);
      this.text = text;
    }
  }

  render() {
    return div();
  }
}
