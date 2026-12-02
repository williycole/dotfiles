// Jujutsu, for a repo with `.jj` at its top (colocated with git, whose HEAD jj keeps detached):
// the nearest bookmark and a compact status instead of "(detached)". Ported from the Herdr TUI
// plugin mroth.jj-status (lib/compute.sh), same tokens:
//   bookmark: "feat" (@ on it) · "feat:: @rx" (@ past it, at change rx) · "@rx" (none; "??" divergent)
//   status:   "!" @ conflicted · ↑A↓D the bookmark vs origin · "*N" @ not empty, N files changed
// Reads only: --ignore-working-copy never snapshots, so an edit shows once something jj runs does.
// Pure (no herdr import) so jj.test.mjs runs under plain node; main.js runs the two reads.

const JJ = ["--no-pager", "--ignore-working-copy", "-R"];
// @ itself: conflict, empty, divergent, change id, changed files, the bookmarks on it.
const AT = 'conflict ++ "\\t" ++ empty ++ "\\t" ++ divergent ++ "\\t" ++ change_id.shortest() ++ "\\t" ++ self.diff().files().len() ++ "\\t" ++ local_bookmarks.map(|b| b.name() ++ if(b.conflict(), "??", "")).join(" ")';
// The bookmarks on @ or its nearest ancestor that has one, each local one followed by its tracked
// remotes while they are out of sync, with how far the remote is ahead of / behind the local one.
const NEAR = 'name ++ if(conflict, "??") ++ "\\t" ++ remote ++ "\\t" ++ if(remote, self.tracking_ahead_count().lower() ++ "\\t" ++ self.tracking_behind_count().lower()) ++ "\\n"';

export const atArgs = (top) => [...JJ, top, "log", "-r", "@", "--no-graph", "-T", AT];
export const nearArgs = (top) => [...JJ, top, "bookmark", "list", "-r", "heads(::@ & bookmarks())", "-T", NEAR];

// The two reads' output -> { name, text, conflict, dirty, ahead, behind }. `name`: the first bookmark
// (what the tail hides when it's main/master), "" with none; `dirty`: files changed, null when @ is empty.
export function parse(at, near) {
  const [conflict, empty, divergent, id, files, onIt = ""] = at.replace(/\n$/, "").split("\t");
  const rows = near.split("\n").filter(Boolean).map((l) => l.split("\t"));
  const names = onIt || rows.filter((r) => !r[1]).map((r) => r[0]).join(" ");
  const name = names.split(" ")[0];
  const text = onIt || (names ? `${names}:: @${id}` : `@${id}${divergent === "true" ? "??" : ""}`);
  const bare = (n) => n.replace(/\?\?$/, "");
  // A remote's ahead is the bookmark's behind, and the other way round.
  const origin = rows.find((r) => r[1] === "origin" && bare(r[0]) === bare(name));
  return {
    name, text,
    conflict: conflict === "true",
    dirty: empty === "true" ? null : Number(files),
    ahead: origin ? Number(origin[3]) : 0,
    behind: origin ? Number(origin[2]) : 0,
  };
}
