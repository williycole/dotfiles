---
id: herdr-tiling-splits-ask
createdAt: 2026-12-24T18:23:32Z
updatedAt: 2026-12-24T18:23:32Z
---

# Ask Herdr for tiling-style splits

Source: owner, 2026-12-24. Not building it in our setup; backlog the ask and send it to Herdr later.

Splits should behave like a tiling window manager (AeroSpace): opening a pane evens out its row or
column, closing one lets the rest grow to fill, and dragging still works until the next open or
close. Today a new split takes half of one pane (three side by side are 50/25/25), and a closed
pane's space goes to one neighbour.

Neither the Herdr app nor the TUI (0.9.4, 0.9.5) has an even-out command. The TUI could be scripted
(split ratios in `herdr pane layout`, the `layout.set_split_ratio` socket call, and the
`pane.created`, `pane.closed` and `layout.updated` plugin events). The app can't, because it gives
mods no pane sizes. Herdr takes no outside pull requests, so the route is a short GitHub Discussion
at https://github.com/herdrdev/herdr/discussions written by the owner. A draft to start from:

> **Splits that even out by themselves**
>
> When I open a split, the new pane takes half of the pane I split, so three side by side end up
> 50/25/25 and I resize by hand every time. When I close one, a single neighbour takes all its space.
> I'd love an option for tiling-window-manager behaviour, as in AeroSpace or i3: panes in a row or
> column share the space evenly when one opens or closes, and dragging still works in between.
> In both the app and the TUI, please.

- Depends on / UI home: the owner's Herdr setup (`home/.local/bin/pde`, `home/.config/herdr-pde`).
- Promote after Herdr answers the Discussion, or if the owner decides to script it in the TUI anyway.
