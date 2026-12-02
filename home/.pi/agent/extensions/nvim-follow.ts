// Follow mode and turn diff for pi: tells Neovim when a turn starts and which file an edit
// or write touched (~/.local/bin/nvim-follow, ~/.config/nvim/lua/follow.lua).
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const run = (args: string[]): void => {
  spawn("nvim-follow", args, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
};

export default function nvimFollow(pi: ExtensionAPI): void {
  // Each prompt starts a turn: snapshot the repo for Neovim's turn diff.
  pi.on("before_agent_start", () => run(["--turn", process.cwd()]));
  pi.on("tool_result", (event: any) => {
    if ((event.toolName !== "edit" && event.toolName !== "write") || event.isError) return;
    if (typeof event.input?.path !== "string") return;
    run([resolve(event.input.path), String(event.details?.firstChangedLine ?? 0)]);
  });
}
