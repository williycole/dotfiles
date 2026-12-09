# Working in this repo

Read README.md first, especially "Links and copies". Most files here are linked
into `~`, and a few are copied. Agents keep getting this wrong, so:

- Before saying a config isn't backed up, look under `home/`, `os/`, `host/`
  and `copy/`, then run `just status`. `~/.config/herdr-app` holds no links on
  purpose. Its backup is `copy/home/.config/herdr-app/`.
- Never turn a copied file into a link. The apps in the README's table break
  links, and Herdr desktop stops reloading mods.
- A file `just status` calls "should be a link, is a real file" is a severed
  link. Repair it the way the README's "Severed links" says. Don't relink it
  blindly: the live file may hold changes the repo doesn't.
- After changing a copied file in `~`, run `just adopt <path>`, then
  `just status`.
- This is a jj repo, colocated with git. Use `jj` for history, never mutating
  `git` commands.
- Make the change and list the files you changed. Commit or push only when
  asked.
