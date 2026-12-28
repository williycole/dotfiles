# dotfiles

Config for my Mac and my Linux (Nobara) machines, kept as plain files. Most are
linked into `~` with symlinks, so the live file and the repo file are the same
file. A few are copied instead, because the app that owns them breaks links.
Both kinds are backed up here. Read [Links and copies](#links-and-copies) before
deciding a file is missing from this repo.

## Layout

```
home/            shared config at its real path   (home/.config/nvim → ~/.config/nvim)
os/darwin/       macOS only                       (zsh, aerospace, karabiner assets, sketchybar)
os/linux/        Linux only                       (bash, KDE bits, .desktop files)
host/<name>/     one machine only                 (hardware-specific files)
copy/            files copied into ~, not linked  (Herdr desktop, Claude settings, Karabiner)
bin/             scripts the recipes call (dots, doctor, install-packages, plasma-sync)
nobara/          Linux desktop + machine setup scripts
look/            the KDE desktop look plasma-sync applies (just look-save shares one)
backgrounds/     wallpapers
packages.yaml    every CLI tool and app, by source (brew, dnf, mise, uv, npm, flatpak)
modes.conf       file modes git cannot carry (0600 for secrets-adjacent files)
targets.conf     apps whose config path differs per OS
external.conf    files vendored from other repos, pinned; refreshed by just external
openspec/        planned and archived changes to this repo
.claude/ .pi/    agent commands and skills for working on this repo
justfile         the front door; `just` lists everything
```

Layering: `home/` first, then `os/<os>/`, then `host/<hostname>/`. Later wins,
so a file at the same path in `os/linux/` replaces the shared one on Linux.
`copy/` has the same three layers: `copy/home/`, `copy/os/<os>/`,
`copy/host/<name>/`.

## Links and copies

A file gets from this repo into `~` one of two ways.

**Linked.** Everything under `home/`, `os/<os>/` and `host/<name>/`.
`~/.config/nvim/init.lua` is a symlink to `home/.config/nvim/init.lua`, so
editing either one edits the repo, and there is nothing to save back. `just
link` makes the links.

**Copied.** Everything under `copy/`. `just copy` writes a real file into `~`.
This is for files an app replaces when it saves, or watches in a way a link
breaks. The live file and the repo file are separate files, so a change made in
`~` is not in the repo until `just adopt <path>` copies it back.

What is copied today, and why a link doesn't work for it:

| In `~` | In the repo | Why not a link |
| --- | --- | --- |
| `.config/herdr-app/` | `copy/home/` | Herdr desktop reloads a mod when you save it, but ignores edits made through a link. File links and folder links both failed (tested 2026-12-01). |
| `.claude/settings.json` | `copy/home/` | Claude Code saves it by writing a new file, which replaces the link. |
| `.config/plannotator-tui/config.toml` | `copy/home/` | No reason recorded. It can probably be a link. |
| `.config/karabiner/karabiner.json` | `copy/os/darwin/` | Karabiner rewrites it on save. |
| `.colima/default/colima.yaml` | `copy/os/darwin/` | Colima rewrites it on `colima start` with flags. |
| `.config/godot/editor_settings-4.7.tres` | `copy/os/linux/` | Godot rewrites it, with Linux-only paths. |

How the copy commands behave:

- `just copy` overwrites a live file only when the repo file is newer.
- `just adopt .config/foo/bar` copies a live file or folder back into the repo.
  A file that is already copied goes back to its own layer, so
  `karabiner.json` lands in `copy/os/darwin/`. Anything new goes to
  `copy/home/`.
- `just status` lists linked files that are missing or severed, and copied files
  that differ from the repo.

### Severed links

A severed link is a linked file that an app replaced with a real file. From then
on the live file is no longer the repo file, and edits stop reaching the repo.
`just status` reports it as "should be a link, is a real file". `just link`
won't repair it, because nothing here deletes a real file in `~`.

To repair one:

1. Compare the live file with the repo file, and keep the version you want in
   the repo.
2. If the app will keep rewriting it, move it to the same path under `copy/` and
   run `just copy`. Add it to the table above.
3. Otherwise delete the live file and run `just link`.

### Is a file backed up?

Look under `home/`, `os/`, `host/` and `copy/`, then run `just status`. A copied
file is as current as its last `just adopt`. `~/.config/herdr-app` holds no
links on purpose: its backup is `copy/home/.config/herdr-app/`.

## Use

```bash
git clone git@github.com:williycole/dotfiles.git ~/Repos/dotfiles
cd ~/Repos/dotfiles
just link       # symlink everything into ~ (never overwrites a real file)
just copy       # write the copied files into ~
just install    # install packages.yaml
just doctor     # green/red health check
```

Day to day: `just update` pulls, relinks, copies, installs, and checks. `just
status` shows what differs between `~` and the repo. `just` lists the rest.

## Maintain

- **Change a linked config.** Edit it in `~` or in the repo; it is the same
  file. Commit.
- **Change a copied config.** Edit it in `~`, run `just adopt <path>`, commit. For
  the Herdr app, adopt the mod's folder: `just adopt
  .config/herdr-app/mods/<name>`.
- **Add a file.** Put it under `home/` at its real path and run `just link`.
  Linux-only or Mac-only files go under `os/<os>/`.
- **Adopt an existing file from `~`.** `just adopt .config/foo/bar` brings it in
  as a copied file. To link it instead, move it to `home/` and run `just link`.
- **Add a tool.** One line in `packages.yaml`, then `just install`.
- **A file an app keeps rewriting.** Move it under `copy/` and run `just copy`.
  See [Severed links](#severed-links).
- **A file that must be 0600.** Add it to `modes.conf`; `just perms`.
- **Agent skills.** Real files in `home/.agents/skills/`; `just link` symlinks
  them and `just install` points each agent at them. Plannotator's skills are
  not in the repo: its installer rewrites them on every update.
- **Standard project layout.** Every repo plans the same way: OpenSpec
  (`openspec/specs`, `changes`, `ideas`) plus wayfinder maps at
  `openspec/wayfinder/<effort>/` (`map.md`, `issues/NN-<slug>.md`, `research/`),
  with tracker rules in `docs/agents/issue-tracker.md`. The `project-init` skill
  sets it up or brings a repo in line; the canonical copy of the layout is its
  `templates/` (`home/.agents/skills/project-init/templates/`).
- **Check wiring.** `just dots-doctor` reports dangling links.

Rules the scripts follow: nothing deletes in `~`; a failure is reported by
name and the run continues; `home/` is the Mac too, so anything Linux-only
goes in `os/linux/`.

## Extension

Optional. Set `DOTS_EXTRA` (default `~/.local/share/dots/extra`) to a directory
with its own `overlay/` (layered last, same `home/`, `os/`, `host/` shape), a
`packages.yaml` (read after this one), and a `justfile` whose `update`,
`doctor`, `desktop` and `pull` recipes run after this repo's. `just extra
<recipe>` runs any of its recipes. Absent by default; nothing here needs it.
