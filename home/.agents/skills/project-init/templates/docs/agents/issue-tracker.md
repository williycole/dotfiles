# Issue tracker: OpenSpec, local markdown

This repo plans in OpenSpec (`openspec/README.md`), not in forge issues, Jira or Linear. Skills
that "publish to the issue tracker" write markdown under `openspec/`, in the pile that matches
what the thing is:

| The skill wants to write | It goes to | Via |
|---|---|---|
| a spec / a build ticket | an OpenSpec change (`openspec/changes/<slug>/`) | `/opsx:propose` (new) or `/openspec-update-change` (existing) |
| a not-planned idea | `openspec/ideas/<slug>.md` | `/backlog` |
| a wayfinder map or ticket | `openspec/wayfinder/<effort>/` | conventions below |

There is no `.scratch/`.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per ticket, committed to the
repo: the map is part of the planning record, not scratch.

- **Map**: `openspec/wayfinder/<effort>/map.md` with sections Destination / Notes / Build order /
  Decisions so far / Not yet specified / Out of scope.
- **Child ticket**: `openspec/wayfinder/<effort>/issues/NN-<slug>.md`, numbered from `01`. No YAML
  frontmatter: a `# <question>` heading, then a `Type:` line (`research` / `prototype` /
  `grilling` / `task`), a `Status:` line (`open` / `claimed` / `resolved`), a `Blocked by: NN, NN`
  line, then the question in the body.
- **Blocking**: unblocked when every ticket on its `Blocked by:` line is `resolved`.
- **Frontier**: open, unblocked, unclaimed files in `issues/`, lowest number first.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under `## Answer`, set `Status: resolved` (with the date and a
  one-line gist), add one line (name wrapping the link + gist) to the map's Decisions so far,
  then record the decision where it lands: `/openspec-update-change` on the change it amends,
  `/opsx:propose` for a change it needs, `/backlog` for a "later", the map's Out of scope for a "no".
- **Research findings** go to `openspec/wayfinder/<effort>/research/NN-<slug>.md` in the working
  copy, never on a pushed branch (never push without the developer's approval).
- **Questions to the developer**: through the Plannotator Inbox when available, **one thread per
  map** (every ticket's questions and updates go there, never a thread per ticket).
- **Done**: when the destination is reached, move the effort to `openspec/wayfinder/archive/`.

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path.
