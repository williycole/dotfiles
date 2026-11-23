---
name: push-all
description: "Commit and push every repo the owner owns under ~, jj or git, whichever each one is. Use for 'push all my repos', 'commit and push everything', 'are all my repos pushed', or an end-of-day sweep."
---

# push-all

A sweep: every repo of the owner's ends committed and on `origin`, or is **parked** with its reason. A parked repo is one a human has to look at; the sweep leaves it exactly as found.

## Steps

1. **Survey.** Run `scripts/survey.sh` from this skill's folder. It finds each repo under `~` whose `origin` belongs to the owner, fetches, and prints one line per repo: `clean`, `todo` or `park`, the kind (`jj` or `git`), the path, and the counts. If the user only asked whether everything is pushed, report the lines and stop here.

2. **Commit** each `todo` repo that has uncommitted work (`undescribed` above 0 for jj, `uncommitted` above 0 for git), using the section for its kind. Read the whole diff first; it is what the message is written from. A diff holding a credential, a private key, or a build product that belongs in an ignore file parks the repo instead.

3. **Push** each `todo` repo, using the section for its kind. A push that origin rejects parks the repo: report the rejection as printed.

4. **Survey again** with `--no-fetch`. Done when every line reads `clean` or `park`. Report one line per repo: what was committed and pushed, and for each parked repo the reason from the survey and what the owner would do next.

## Commit messages

Match the repo: read its last ten subjects (`jj log -r '::@' -n 10` or `git log -n 10 --format=%s`) and write in that voice. One commit per repo; split by path only when the diff holds plainly unrelated work. Write the message to a file in the scratch directory and feed that file to the command. No attribution lines.

## jj repos

The survey line names the `bookmark` and the `tip` (`@` when the working copy holds changes, else `@-`). Use `jj` for everything here, in colocated repos too.

- **Commit:** `jj describe --stdin < msgfile` for each undescribed commit (`jj log -r '<bookmark>@origin..<tip> ~ empty() & description(exact:"")'` lists them; pass `-r` for one that is not `@`).
- **Move the bookmark to the tip:** `jj bookmark set <bookmark> -r <tip>`, then `jj new` if the tip was `@`, so the pushed commit is no longer the working copy.
- **Push:** `jj git push --bookmark <bookmark>`.

## git repos

- **Commit:** `git add -A`, then `git commit -F msgfile`.
- **Push:** `git push`, or `git push -u origin <branch>` when the survey says `no-upstream`.

## What the survey parks

- **No single bookmark under the working copy** (jj): the work is on no named line, or on two. The owner picks the bookmark.
- **Conflicted commits** or **merge or rebase in progress**: the owner resolves.
- **Diverged from origin**: both sides moved. Say what origin gained (`jj log -r '<tip>..<bookmark>@origin'`, `git log HEAD..@{u}`); the owner decides on the rebase.
- **Detached HEAD** (git).

Also report, without acting on them: `strays` (commits on no remote and outside the current line), `stashes`, and `fetch-failed`. A failed fetch means the counts are measured against the last origin state this machine saw, so say that beside the repo.
