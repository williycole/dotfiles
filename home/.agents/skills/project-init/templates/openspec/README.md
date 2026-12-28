# OpenSpec — {{PROJECT_NAME}}

Spec-driven workflow: describe a change as docs *before* writing code, build against
them, then fold the result into a permanent spec library. OpenSpec is the source of truth
for work; any forge (GitHub/GitLab) is downstream.

**Mental model:** `specs/` = now · `changes/` = becoming · `ideas/` = maybe · `wayfinder/` = deciding.

## Layout

```
openspec/
├── config.yaml          # schema: spec-driven + project context
├── specs/               # WHAT IS — capabilities now (auto-updated on archive; never hand-edit)
├── changes/             # WHAT'S CHANGING — one folder per in-flight change
│   ├── <slug>/          #   proposal.md · design.md · tasks.md · .openspec.yaml · specs/<cap>/spec.md (delta)
│   └── archive/         #   completed changes, dated; delta folds into specs/
├── ideas/               # MAYBE — one note per not-planned idea (id/createdAt/updatedAt header)
└── wayfinder/           # DECIDING — one map per effort too big for one session
    ├── <effort>/
    │   ├── map.md                # Destination · Notes · Build order · Decisions so far · Not yet specified · Out of scope
    │   ├── issues/NN-<slug>.md   # one decision ticket per file (Type / Status / Blocked by)
    │   └── research/NN-<slug>.md # findings a ticket produced
    └── archive/         #   efforts whose destination was reached
```

`.openspec.yaml` holds only `schema` / `created` / `skip_specs`. A forge link, if any, is a
`## Tracking` line in the change's `proposal.md`.

## Lifecycle

```
ideas → propose → apply → archive → sync
(note)  (change)  (build)  (move)    (fold delta into specs/)
```

- `/backlog` — park an idea as a note in `ideas/`
- `/wayfinder` — too big for one session: chart a map of decision tickets in `wayfinder/<effort>/`
- `/grilling` — decide one ticket (or one idea) in one sitting
- `/opsx:explore` — think an idea through
- `/opsx:propose` — generate a full change (proposal + design + specs + tasks)
- `/opsx:apply` — implement tasks, ticking `tasks.md`
- `/opsx:archive` — finalize: move to `archive/`, fold deltas into `specs/`

A resolved wayfinder ticket flows out: into an existing change (`/openspec-update-change`),
a new change (`/opsx:propose`), an idea (`/backlog`), or the map's Out of scope. Wayfinder
maps are never built from directly. Tracker conventions: `docs/agents/issue-tracker.md`.
