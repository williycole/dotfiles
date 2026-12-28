# {{PROJECT_NAME}} — Agent Rules

The single source of truth for how agents work in this repo. Read before acting.

## Guardrails (never violate)

- Never push without the exact words "push this".
- Never approve or merge a PR/MR. Developers are the only merge gate; AI-opened ones are drafts.
- Force-push only your own branch. Never force-push `main` or a branch someone else is working on.
- Run the project's local check (see Stack) before any push, and fix what it finds.
- "Read-only" means no edits: read, search and read-only commands only.

## Workflow

Spec-driven via OpenSpec (`openspec/`): `ideas → propose → apply → archive`, with `/wayfinder` maps for
efforts too big to decide in one session. See `openspec/README.md`; tracker conventions for
skills that "publish to the issue tracker": `docs/agents/issue-tracker.md`.

- The OpenSpec change is the source of truth. If something isn't decided in its docs, stop and
  ask; don't make a product decision silently.
- Build one `## N` section of `tasks.md` at a time. Run `/code-review --fix`, then leave the
  section uncommitted for the developer's review. Commit only when that review comes back with no
  notes.
- To replace something, build the new one, then delete the old one right away, so nothing can
  keep using it. Never move it aside "for now".
- Never report a sub-agent's work as done without reading its diff.

## Standards

- **TDD.** Every new module/package gets at least one test written before or alongside
  it. Do not commit implementation without a corresponding test.
- **Never skip or comment out a failing test** to get green. Fix it, or flag it.
- **Self-review before commit.** Read your own diff. Take extra care with code that handles
  sign-in, data sent in by other services, or anything a user types.
- **Commit format.** `#{issue}: {short description}` (or `{type}({scope}): {desc}` when
  not issue-driven).

## Stack

<!-- TODO: language(s), framework(s), how to run/test. -->

## Skills manifest (for sub-agents)

| Task | Skill |
|------|-------|
| Park an idea for later | `/backlog` (a note in `openspec/ideas/`) |
| Chart an effort too big for one session | `/wayfinder` (a map in `openspec/wayfinder/<effort>/`) |
| Decide one ticket in one sitting | `/grilling` |
| Think an idea through | `/opsx:explore` |
| Plan a change | `/opsx:propose` |
| Check the plan against the code before building | `spec-check` |
| Build it | `/opsx:apply` |
| Review the diff before a human does | `/code-review --fix` |
| Human review | however the developer reviews (e.g. `plannotator review`) |

Project-specific rules (architecture, stack idioms, the risky jobs and their one safe path)
go in this file, under their own headings.

## Corrections: what agents get wrong here

Each entry: the wrong claim, what's true, and the command that proves it. Check, don't remember.
Add one when a wrong claim costs real time; delete it when the code changes.

- **Claims that something is unused or doesn't exist are the most often wrong.** Prove absence
  with a search tool, and say how you proved it.
