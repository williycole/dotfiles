#!/usr/bin/env bash
# Names this Claude Code session after its Herdr tab, or after its space when the space has only
# that tab, so a name is given once: Herdr shows the session's name back (an unnamed tab follows
# its agent's title, and the agents list uses it). Herdr desktop app (HC_TERMINAL_ID) and the TUI
# (HERDR_PANE_ID) alike. SessionStart and UserPromptSubmit; after the start it names the session
# only when the Herdr name changed, so a /rename stands until the tab or space is renamed. An
# unnamed tab (called by its number) or space (called after its folder) leaves the session alone.
in=$(cat)
event=$(jq -r '.hook_event_name // empty' <<<"$in")
sid=$(jq -r '.session_id // empty' <<<"$in")
[ -n "$event" ] && [ -n "$sid" ] || exit 0

if [ -n "${HC_TERMINAL_ID:-}" ]; then
  read -r tab space tabs < <(herdr-app ls 2>/dev/null | jq -r --arg t "$HC_TERMINAL_ID" '
    first(.spaces[] as $s | $s.tabs[] | select(any(.terminals[]; .terminal == $t))
      | [.name, $s.name, ($s.tabs | length)] | map(tostring | @uri) | join(" ")) // empty')
elif [ -n "${HERDR_PANE_ID:-}" ]; then
  pane=$(herdr pane get "$HERDR_PANE_ID" 2>/dev/null) || exit 0
  t=$(herdr tab get "$(jq -r '.result.pane.tab_id' <<<"$pane")" 2>/dev/null)
  w=$(herdr workspace get "$(jq -r '.result.pane.workspace_id' <<<"$pane")" 2>/dev/null)
  read -r tab space tabs < <(jq -rn --argjson t "${t:-null}" --argjson w "${w:-null}" \
    '[$t.result.tab.label, $w.result.workspace.label, $w.result.workspace.tab_count] | map(tostring | @uri) | join(" ")')
else
  exit 0
fi
dec() { printf '%b' "${1//%/\\x}"; }
tab=$(dec "${tab:-}"); space=$(dec "${space:-}")

# ponytail: neither host says whether a space was named; an unnamed one is called after its
# folder or repo (~ at home), so that name counts as unnamed. A space named after its folder loses.
here=$(jj root 2>/dev/null || git rev-parse --show-toplevel 2>/dev/null || pwd)
name=""
if [ -n "$tab" ] && [ "$tab" != null ] && ! [[ $tab =~ ^[0-9]+$ ]]; then name=$tab
elif [ "${tabs:-0}" = 1 ] && [ -n "$space" ] && [ "$space" != null ] && [ "$space" != "~" ] \
  && [ "$space" != "$(basename "$here")" ] && [ "$space" != "$(basename "$PWD")" ]; then name=$space
fi
[ -n "$name" ] || exit 0

cache="${TMPDIR:-/tmp}/claude-herdr-name"; mkdir -p "$cache"
[ "$event" = SessionStart ] || [ "$(cat "$cache/$sid" 2>/dev/null)" != "$name" ] || exit 0
printf '%s' "$name" >"$cache/$sid"
jq -n --arg e "$event" --arg n "$name" '{hookSpecificOutput: {hookEventName: $e, sessionTitle: $n}}'
