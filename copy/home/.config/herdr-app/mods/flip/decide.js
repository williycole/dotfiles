// What the active tab needs so the slot's view and Neovim's zoom agree. No herdr imports, so
// `node decide.test.mjs` can run it.
//   view:  "chat" (the layout's panel hidden) or the panel's view (files, git, diff, search)
//   here:  the tab's panes ({ pane, zoomed, program })
//   mine:  the pane flip zoomed in this tab, or null
// Returns null (nothing to do) or { hide?, zoom?, mine }: hide the panel, toggle that pane's
// zoom, and what flip owns in this tab afterwards.
export function decide(view, here, mine) {
  const nvim = here.find((p) => p.program?.key === "nvim");
  const zoomed = here.find((p) => p.zoomed)?.pane ?? null;
  // Not a Neovim | chat tab: the panel shows and hides on its own.
  if (!nvim || here.length < 2) return mine ? { mine: null } : null;
  if (view === "chat") return mine ? { zoom: zoomed, mine: null } : null;
  if (zoomed === nvim.pane) return mine ? null : { mine: nvim.pane };
  // The zoom flip made moved to another pane (an agent focused) or was undone: back to Chat.
  if (mine) return { hide: true, zoom: zoomed, mine: null };
  return { zoom: nvim.pane, mine: nvim.pane };
}

// Each tab's view (shared `flip.views`: { tab: view }), so a tab shows what it showed last.
// The view when the active tab becomes `tab`: its own, else Chat. On flip's first draw a tab
// with none keeps what is shown (null: nothing to do).
export function viewFor(views, tab, first) {
  return views[tab] ?? (first ? null : "chat");
}

// `views` with `tab` now showing `view`, and the tabs no longer `live` (closed) left out.
export function keep(views, live, tab, view) {
  const next = Object.fromEntries(Object.entries(views).filter(([id]) => live.has(id)));
  next[tab] = view;
  return next;
}
