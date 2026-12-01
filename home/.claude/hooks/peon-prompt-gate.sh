#!/bin/bash
# Runs peon-ping's two UserPromptSubmit scripts only when the prompt is one of their commands.
#
# peon-ping's hook-handle-use.sh and hook-handle-rename.sh start python3 two or three times and
# walk the process tree on EVERY prompt, before they check whether it is `/peon-ping-use` or
# `/peon-ping-rename`. Under load that passes Claude Code's hook timeout and prints a red
# "timed out" line on ordinary prompts. This checks the raw input first, in bash, and only hands
# it to the real script when it could be theirs.
#
# Upstream: PeonPing/peon-ping does the same work unconditionally (checked 2026-11-17, v2.37.0).
# If they add an early exit, point settings.json back at their scripts and delete this.

scripts="$HOME/.claude/hooks/peon-ping/scripts"
input=$(cat)

case "$input" in
  *'/peon-ping-use'*) printf '%s' "$input" | "$scripts/hook-handle-use.sh" ;;
  *'/peon-ping-rename'*) printf '%s' "$input" | "$scripts/hook-handle-rename.sh" ;;
  *) exit 0 ;;
esac
