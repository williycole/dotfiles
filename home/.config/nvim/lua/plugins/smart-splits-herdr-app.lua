-- smart-splits backend for the Herdr DESKTOP app (herdr-app). The TUI backend
-- (smart-splits-backend-herdr, my-extras.lua) needs HERDR_ENV/HERDR_PANE_ID,
-- which desktop terminals don't have; they get HC_TERMINAL_ID instead.
--
-- Herdr's half is the `nav` mod (~/.config/herdr-app/mods/nav): keys.json binds
-- ctrl+h/j/k/l to nav.left/down/up/right, and for an nvim pane the mod sends the
-- key in here. At a split edge this asks Herdr to move pane focus.
--
-- Active only when HC_TERMINAL_ID is set and HERDR_ENV ~= "1", so inside the TUI
-- the herdr backend still wins and nothing changes there. Listed after it.
-- File name sorts after my-extras.lua on purpose: lazy merges `opts` in import
-- order, so this function sees `mux.backend` already set there.

local DIRS = { left = true, down = true, up = true, right = true }

---@type SmartSplitsBackend
local herdr_app = {
  name = "herdr-app",
  protocol_version = "3.0.0",
  detect = function()
    return vim.env.HC_TERMINAL_ID ~= nil and vim.env.HERDR_ENV ~= "1"
  end,
  -- Fire and forget (~16ms CLI) so a slow app never stalls the editor.
  -- ponytail: always "handled", so at the outermost edge nothing happens (the
  -- TUI wraps there). `herdr-app do pane.go` answers ok even with no pane that
  -- way; wrapping needs a before/after `herdr-app status` check.
  move = function(direction)
    if not DIRS[direction] then
      return false
    end
    return (pcall(vim.system, { "herdr-app", "do", "pane.go", "--direction", direction }))
  end,
}

return {
  {
    "smart-splits-nvim/smart-splits.nvim",
    opts = function(_, opts)
      opts.mux = opts.mux or {}
      local b = opts.mux.backend
      opts.mux.backend = vim.list_extend(vim.islist(b) and b or { b }, { herdr_app })
    end,
  },
}
