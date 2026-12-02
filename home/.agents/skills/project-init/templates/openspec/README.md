# OpenSpec — {{PROJECT_NAME}}

Spec-driven workflow: describe a change as docs *before* writing code, build against
them, then fold the result into a permanent spec library.

**Mental model:** `specs/` = now · `changes/` = becoming · `backlog/` = maybe.

## Layout

```
openspec/
├── config.yaml          # schema: spec-driven + project context
├── specs/               # WHAT IS — capabilities now (auto-updated on archive)
├── changes/             # WHAT'S CHANGING — one folder per in-flight change
│   └── archive/         #   completed changes, dated; delta folds into specs/
└── backlog/             # MAYBE — one short note per idea, before it is a change
```

## Lifecycle

```
backlog → propose → apply → archive → sync
 (note)   (change)  (build)  (move)    (fold delta into specs/)
```

- `/backlog` — park an idea as a note in `backlog/`
- `/opsx:explore` — think an idea through (in conversation; nothing written)
- `/opsx:propose` — generate a full change (proposal + design + specs + tasks)
- `/opsx:apply` — implement tasks, ticking `tasks.md`
- `/opsx:archive` — finalize: move to `archive/`, fold deltas into `specs/`
