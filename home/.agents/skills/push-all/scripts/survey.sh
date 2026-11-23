#!/usr/bin/env bash
# Survey every repo of the owner's under ~: one line per repo saying whether it
# is clean, has work to commit or push (todo), or needs a human (park).
# Changes nothing except a fetch from origin.
#
#   survey.sh [--no-fetch]
#
# PUSH_ALL_ROOT   where to look (default: $HOME, four levels deep)
# PUSH_ALL_OWNER  whose repos count (default: the owner in the dotfiles origin)
set -u

fetch=1
[ "${1:-}" = "--no-fetch" ] && fetch=0
root=${PUSH_ALL_ROOT:-$HOME}

# The path component before the repo name, for https, ssh and proxied URLs.
owner_of() {
  printf '%s\n' "$1" | sed -e 's/\.git$//' -e 's#/*$##' | tr ':' '/' | awk -F/ 'NF>1{print $(NF-1)}'
}

origin_url() { # origin_url <dir> <kind>
  if [ "$2" = jj ]; then
    (cd "$1" && jj git remote list 2>/dev/null | awk '$1=="origin"{print $2}')
  else
    git -C "$1" remote get-url origin 2>/dev/null
  fi
}

emit() { # emit <state> <kind> <dir> <details>
  printf '%-5s %-3s %s  %s\n' "$1" "$2" "$(printf '%s' "$3" | sed "s#^$HOME#~#")" "$4"
}

jjn() { jj log --no-graph -r "$1" -T '"x\n"' 2>/dev/null | wc -l | tr -d ' '; }

survey_jj() {
  cd "$1" || return
  local note="" tip b base unpushed undescribed behind=0 conflicts strays
  if [ "$fetch" = 1 ]; then jj git fetch --remote origin >/dev/null 2>&1 || note=" fetch-failed"; fi
  jj status >/dev/null 2>&1 # snapshot the working copy

  # The tip is the working copy when it holds changes, else its parent.
  if [ "$(jjn '@ ~ empty()')" = 1 ]; then tip=@; else tip=@-; fi
  strays=$(jjn "(remote_bookmarks()..) ~ ::@ ~ empty()")

  b=$(jj log --no-graph -r "heads(::$tip & bookmarks())" \
    -T 'local_bookmarks.map(|x| x.name()).join("\n") ++ "\n"' 2>/dev/null | sed '/^$/d')
  if [ "$(printf '%s' "$b" | grep -c .)" != 1 ]; then
    conflicts=$(jjn "$tip & conflicts()")
    emit park jj "$1" "no single bookmark under the working copy; conflicted=$conflicts strays=$strays$note"
    return
  fi

  base="\"$b\"@origin"
  if jj log --no-graph -r "$base" -T '""' >/dev/null 2>&1; then
    behind=$(jjn "$tip..$base")
  else
    base="remote_bookmarks()"
    note="$note not-on-origin-yet"
  fi
  unpushed=$(jjn "($base..$tip) ~ empty()")
  undescribed=$(jjn "($base..$tip) ~ empty() & description(exact:'')")
  conflicts=$(jjn "($base..$tip) & conflicts()")

  local d="bookmark=$b tip=$tip unpushed=$unpushed undescribed=$undescribed behind=$behind strays=$strays$note"
  if [ "$conflicts" != 0 ]; then emit park jj "$1" "conflicted commits; $d"
  elif [ "$behind" != 0 ] && [ "$unpushed" != 0 ]; then emit park jj "$1" "diverged from origin; $d"
  elif [ "$unpushed" != 0 ]; then emit todo jj "$1" "$d"
  else emit clean jj "$1" "$d"
  fi
}

survey_git() {
  cd "$1" || return
  local note="" br dirty ahead=0 behind=0 strays stash gd
  if [ "$fetch" = 1 ]; then git fetch --quiet origin 2>/dev/null || note=" fetch-failed"; fi
  br=$(git symbolic-ref -q --short HEAD) || { emit park git "$1" "detached HEAD$note"; return; }
  gd=$(git rev-parse --git-dir)
  if [ -n "$(git ls-files -u)" ] || [ -e "$gd/MERGE_HEAD" ] || [ -d "$gd/rebase-merge" ] || [ -d "$gd/rebase-apply" ]; then
    emit park git "$1" "merge or rebase in progress on $br$note"
    return
  fi
  dirty=$(git status --porcelain | wc -l | tr -d ' ')
  if git rev-parse -q --verify '@{u}' >/dev/null 2>&1; then
    set -- "$1" $(git rev-list --left-right --count '@{u}...HEAD')
    behind=$2 ahead=$3
  else
    ahead=$(git rev-list --count HEAD --not --remotes 2>/dev/null || echo 0)
    note="$note no-upstream"
  fi
  strays=$(git rev-list --count --branches --not --remotes HEAD 2>/dev/null || echo 0)
  stash=$(git stash list | wc -l | tr -d ' ')

  local d="branch=$br uncommitted=$dirty unpushed=$ahead behind=$behind strays=$strays stashes=$stash$note"
  if [ "$behind" != 0 ] && { [ "$ahead" != 0 ] || [ "$dirty" != 0 ]; }; then emit park git "$1" "diverged from origin; $d"
  elif [ "$dirty" != 0 ] || [ "$ahead" != 0 ]; then emit todo git "$1" "$d"
  else emit clean git "$1" "$d"
  fi
}

owner=${PUSH_ALL_OWNER:-}
if [ -z "$owner" ]; then
  for d in "$root/Repos/dotfiles" "$root/Repos/personal/dotfiles"; do
    [ -d "$d" ] || continue
    k=git; [ -d "$d/.jj" ] && k=jj
    owner=$(owner_of "$(origin_url "$d" "$k")")
    [ -n "$owner" ] && break
  done
fi
if [ -z "$owner" ]; then
  echo "survey: no owner found; set PUSH_ALL_OWNER to the account whose repos count" >&2
  exit 2
fi

find "$root" -maxdepth 4 \
  \( -name node_modules -o -name .cache -o -name .local -o -name Library -o -name .Trash \) -prune \
  -o \( -name .jj -o -name .git \) -print -prune 2>/dev/null |
  sed -e 's#/\.jj$##' -e 's#/\.git$##' | sort -u |
  while IFS= read -r dir; do
    kind=git; [ -d "$dir/.jj" ] && kind=jj
    [ "$(owner_of "$(origin_url "$dir" "$kind")")" = "$owner" ] || continue
    if [ "$kind" = jj ]; then (survey_jj "$dir"); else (survey_git "$dir"); fi
  done
