---
name: backlog
description: "Capture a not-yet-planned idea as a free-form note in openspec/ideas/ without derailing the current work. Use for 'backlog this', 'add to backlog', 'someday we need X', 'note this for later', or a batch of 'eventually' ideas that come up mid-conversation. NOT for starting real work — never creates an openspec change."
---

# backlog

Drop an idea into `openspec/ideas/` and get back to what you were doing. A sidequest: you wandered off to talk about something else for a minute, this parks it so the wandering costs nothing, then you return.

Backlog is the "maybe" pile. It is not a change and not a spec. `specs/` = now, `changes/` = becoming, `ideas/` = maybe. This skill only ever touches `ideas/`.

## The one rule that matters

**Never create an openspec change.** No `openspec new change`, no `just promote`, no `changes/` edits, no proposal/spec/task scaffolding. Promotion from backlog to a real change is a deliberate human call made later. Your job is capture, not planning. If the idea clearly deserves to be worked now, say so in one line and let the user decide — do not promote it yourself.

## What a backlog note is

A single free-form markdown file at `openspec/ideas/<slug>.md`. It starts with a three-line header that [OpenSpec UI](https://github.com/ToruAI/openspec-ui) needs to show it on the board (`id` = the file name without `.md`, plus `createdAt` and `updatedAt`). **No other frontmatter, no acceptance-criteria checklist, no ceremony** — that scaffolding belongs to changes, not backlog. Just a short readable note. Match the notes already in the folder; read one first if unsure of the house voice.

Shape (keep it short — a few sentences, not a document):

```markdown
---
id: <slug, same as the file name>
createdAt: <now, ISO 8601>
updatedAt: <now, ISO 8601>
---

# <Human title>

Source: <who>, <date>. <one-line priority/scope note, e.g. "Not needed for X; backlog.">

<1–3 short paragraphs: what it is, why it might matter. Plain language.>

- Depends on / UI home: <related change slug(s) or component, if known>
- Promote after <the condition that would make this worth planning>.
```

The `Source`/`Promote after` lines are the useful discipline — they say where it came from and what has to be true before it graduates. Keep them.

## Steps

1. Find the ideas dir: the nearest `openspec/ideas/` (create it if the repo has `openspec/` but no `ideas/`). Always write there, with the header. If the repo still has an old `openspec/backlog/` folder, say so in one line and leave it alone; moving it is the person's call. If there is no `openspec/` here, say so and stop — this is an openspec-only skill.
2. Slug it: `<area>-<short-descriptor>`, kebab, lowercase, a few words. Match sibling filenames.
3. Write `openspec/ideas/<slug>.md` in the shape above. Fill the header (`id` = slug, both times = now) and `Source` with who raised it and today's date. Cross-link a related change/backlog slug when you know one.
4. Batch: if the user threw several ideas at once, write one file per idea in a single pass.
5. Report back as a short list: each file written + its one-line gist. Then return to whatever was interrupted — do not expand into planning any of them.

## Don't

- Don't create or edit anything under `changes/` or `specs/`.
- Don't add anything to the header beyond `id`, `createdAt` and `updatedAt`, and no acceptance-criteria template.
- Don't turn a one-line idea into a design doc. If it needs real thinking, that is `/opsx:explore`, not this.
