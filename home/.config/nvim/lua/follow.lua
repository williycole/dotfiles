-- Follow mode: when an agent edits a file under this Neovim's cwd, open it as a buffer
-- and jump to the change. Agent hooks run ~/.local/bin/nvim-follow, which reaches every
-- Neovim through the sockets started here.
local M = { enabled = true }

local dir = (vim.env.XDG_RUNTIME_DIR or (vim.env.HOME .. "/.cache")) .. "/nvim-follow"
vim.fn.mkdir(dir, "p")
-- Named after the Herdr terminal when there is one, so Herdr can reach this Neovim in particular.
pcall(vim.fn.serverstart, dir .. "/" .. (vim.env.HC_TERMINAL_ID or vim.fn.getpid()) .. ".sock")

-- Tells Herdr's Files tree which file this Neovim shows, so the tree follows it like neo-tree.
if vim.env.HC_TERMINAL_ID and vim.env.HERDR_ENV ~= "1" then
  vim.api.nvim_create_autocmd("BufEnter", {
    callback = function(ev)
      local name = vim.api.nvim_buf_get_name(ev.buf)
      if vim.bo[ev.buf].buftype == "" and name ~= "" then
        local f = io.open(dir .. "/current-" .. vim.env.HC_TERMINAL_ID, "w")
        if f then
          f:write(name)
          f:close()
        end
      end
    end,
  })
end

-- Shows `file` at `line` (0: its first change). `asked`: you picked it in Herdr. An agent's
-- edit jumps only from Normal mode: while you type or select, it just joins the buffer list.
local function show(file, line, asked)
  local buf = vim.fn.bufnr(file)
  local listed = buf ~= -1 and vim.bo[buf].buflisted
  if asked then
    vim.cmd.stopinsert()
  end
  if (asked or vim.api.nvim_get_mode().mode == "n") and pcall(vim.cmd.edit, vim.fn.fnameescape(file)) then
    buf = vim.api.nvim_get_current_buf()
    if line > 0 then
      pcall(vim.api.nvim_win_set_cursor, 0, { line, 0 })
      vim.cmd("normal! zz")
    elseif not asked then
      -- No line (a shell command edited it): jump to its first change once the diff is in.
      vim.defer_fn(function()
        if vim.api.nvim_get_current_buf() == buf then
          pcall(MiniDiff.goto_hunk, "first")
        end
      end, 500)
    end
  else
    buf = vim.fn.bufadd(file)
    vim.bo[buf].buflisted = true
  end
  pcall(vim.cmd.checktime, buf)
  if not asked and not listed then
    vim.b[buf].agent_opened = true
  end
end

-- An agent edited `file`. Called through `nvim --remote-expr`: answers at once, works later.
function M.open(file, line)
  file = vim.fn.fnamemodify(file, ":p")
  local cwd = vim.fn.getcwd() .. "/"
  if not M.enabled or file:sub(1, #cwd) ~= cwd then
    return 0
  end
  vim.schedule(function()
    show(file, line, false)
  end)
  return 1
end

-- You picked `file` in Herdr (Files, search, go to file, a terminal link): open it here.
function M.edit(file, line)
  vim.schedule(function()
    show(vim.fn.fnamemodify(file, ":p"), line, true)
  end)
  return 1
end

-- Closes the buffers follow opened, except ones with unsaved changes (and, with
-- `keep_shown`, ones on screen).
function M.close(keep_shown)
  for _, buf in ipairs(vim.api.nvim_list_bufs()) do
    if vim.b[buf].agent_opened and not vim.bo[buf].modified and not (keep_shown and vim.fn.bufwinid(buf) ~= -1) then
      Snacks.bufdelete(buf)
    end
  end
end

-- You sent the agent a new prompt (`nvim-follow --turn`): the files it opened in earlier
-- rounds close, so the buffer list shows only this round's work. Only a Neovim working in
-- that repo (`root`) listens.
function M.new_turn(root)
  local cwd = vim.fn.getcwd()
  if root and (cwd .. "/"):sub(1, #root + 1) ~= root .. "/" and (root .. "/"):sub(1, #cwd + 1) ~= cwd .. "/" then
    return 0
  end
  vim.schedule(function()
    M.close(true)
  end)
  return 1
end

-- Opens every changed file in this repo (`pde changed`: what isn't committed, else the last change) as
-- buffers, at most 30. Pressed again later it adds what changed since and shows the first new
-- one; with nothing new you stay where you are. <leader>gO here, ctrl+space O in Herdr.
function M.open_changed()
  vim.schedule(function()
    local files = vim.fn.systemlist({ "pde", "changed", vim.fn.getcwd() })
    if vim.v.shell_error ~= 0 or #files == 0 then
      return vim.notify("No changed files")
    end
    local first, new = nil, 0
    for i, file in ipairs(files) do
      if i > 30 then
        break
      end
      local buf = vim.fn.bufnr(file)
      if buf == -1 or not vim.bo[buf].buflisted then
        buf = vim.fn.bufadd(file)
        vim.bo[buf].buflisted = true
        new, first = new + 1, first or file
      end
    end
    vim.cmd.checktime()
    if first and vim.api.nvim_get_mode().mode == "n" then
      pcall(vim.cmd.edit, vim.fn.fnameescape(first))
    end
    local more = #files > 30 and (" (first 30 of " .. #files .. ")") or ""
    vim.notify(new == 0 and ("No new changed files" .. more) or ("Opened " .. new .. " changed file" .. (new == 1 and "" or "s") .. more))
  end)
  return 1
end

-- "N more changed" in the status line: changed files in this repo not open here yet
-- (<leader>gO opens them). Rechecked a moment after you switch buffers, come back to Neovim,
-- pause, save, or a file reloads; buffers opening and closing recount without asking the repo.
local changed, more = {}, 0
local function recount()
  more = 0
  for _, file in ipairs(changed) do
    local buf = vim.fn.bufnr(file)
    if buf == -1 or not vim.bo[buf].buflisted then
      more = more + 1
    end
  end
end
local bases, rebase = {}, nil -- red/green, below
local timer = assert(vim.uv.new_timer())
local function recheck()
  timer:start(300, 0, vim.schedule_wrap(function()
    vim.system({ "pde", "changed", vim.fn.getcwd() }, { text = true }, function(r)
      vim.schedule(function()
        changed = r.code == 0 and vim.split(r.stdout, "\n", { trimempty = true }) or {}
        recount()
        for root in pairs(bases) do
          rebase(root)
        end
      end)
    end)
  end))
end
local group = vim.api.nvim_create_augroup("more_changed", {})
vim.api.nvim_create_autocmd({ "BufEnter", "FocusGained", "CursorHold", "BufWritePost", "FileChangedShellPost", "DirChanged" }, {
  group = group,
  callback = recheck,
})
vim.api.nvim_create_autocmd({ "BufAdd", "BufDelete" }, {
  group = group,
  callback = function()
    vim.schedule(recount)
  end,
})
recheck()

function M.more_changed()
  return more > 0 and (more .. " more changed") or ""
end

function M.toggle()
  M.enabled = not M.enabled
  vim.notify("Follow agent edits: " .. (M.enabled and "on" or "off"))
end

-- Red/green (mini.diff): each file against `pde base`, the last commit while anything is
-- uncommitted, else the one before the last change (agents often commit their work): all
-- the work in progress, the same files `pde changed` lists. Rechecked with the count above.
local function set_ref(buf, root)
  local rel = vim.api.nvim_buf_get_name(buf):sub(#root + 2)
  local cmd = vim.uv.fs_stat(root .. "/.jj")
      and { "jj", "--ignore-working-copy", "file", "show", "-r", bases[root], 'root-file:"' .. rel:gsub('[\\"]', "\\%0") .. '"' }
    or { "git", "show", bases[root] .. ":" .. rel }
  vim.system(cmd, { cwd = root, text = true }, function(r)
    vim.schedule(function()
      -- Not in the base means it is new: all of it is green.
      if vim.api.nvim_buf_is_valid(buf) then
        pcall(MiniDiff.set_ref_text, buf, r.code == 0 and r.stdout or "")
      end
    end)
  end)
end

-- Asks for `root`'s base again; when it moved, every open file there compares with the new one.
rebase = function(root)
  vim.system({ "pde", "base", root }, { text = true }, function(r)
    local base = vim.trim(r.stdout or "")
    vim.schedule(function()
      if r.code ~= 0 or base == "" or base == bases[root] then
        return
      end
      bases[root] = base
      for _, buf in ipairs(vim.api.nvim_list_bufs()) do
        if vim.b[buf].pde_root == root then
          set_ref(buf, root)
        end
      end
    end)
  end)
end

M.source = {
  name = "changed",
  attach = function(buf)
    local path = vim.api.nvim_buf_get_name(buf)
    local root = path ~= "" and vim.fs.root(path, { ".jj", ".git" })
    if not root then
      return false
    end
    vim.b[buf].pde_root = root
    if bases[root] then
      set_ref(buf, root)
    else
      rebase(root)
    end
  end,
}

-- Cursor-style colors for the inline diff: removed text on a red tint, new text on a green
-- tint, the exact changed words a step stronger (Kanagawa Wave's winterRed / winterGreen).
local function diff_colors()
  local red, green = "#43242b", "#2b3328"
  vim.api.nvim_set_hl(0, "MiniDiffOverDelete", { bg = red })
  vim.api.nvim_set_hl(0, "MiniDiffOverContext", { bg = red })
  vim.api.nvim_set_hl(0, "MiniDiffOverChange", { bg = "#6e2b33" })
  vim.api.nvim_set_hl(0, "MiniDiffOverAdd", { bg = green })
  vim.api.nvim_set_hl(0, "MiniDiffOverContextBuf", { bg = green })
  vim.api.nvim_set_hl(0, "MiniDiffOverChangeBuf", { bg = "#3d5a36" })
end
diff_colors()
vim.api.nvim_create_autocmd("ColorScheme", { callback = diff_colors })

-- Cursor-style: a buffer with changes shows them inline the first time (mini.diff overlay:
-- removed lines in red, new ones in green). <leader>go hides it in one buffer;
-- M.toggle_inline (Herdr's ctrl-cmd-d) turns it off or on everywhere.
M.inline = true
vim.api.nvim_create_autocmd("User", {
  pattern = "MiniDiffUpdated",
  callback = function(ev)
    local buf, summary = ev.buf, vim.b[ev.buf].minidiff_summary
    if not M.inline or not summary or summary.source_name ~= "changed" or (summary.n_ranges or 0) == 0 or vim.b[buf].follow_inline then
      return
    end
    vim.b[buf].follow_inline = true
    local data = MiniDiff.get_buf_data(buf)
    if data and not data.overlay then
      MiniDiff.toggle_overlay(buf)
    end
  end,
})

-- Called by `nvim-follow --turn` when you send the agent a prompt: a good moment to recheck.
function M.turn()
  vim.schedule(recheck)
  return 1
end

-- Inline diff on or off in every buffer (called through `nvim-follow --inline`).
function M.toggle_inline()
  M.inline = not M.inline
  for _, buf in ipairs(vim.api.nvim_list_bufs()) do
    local data = vim.api.nvim_buf_is_loaded(buf) and MiniDiff.get_buf_data(buf)
    if data and data.overlay ~= M.inline then
      MiniDiff.toggle_overlay(buf)
    end
  end
  vim.notify("Inline diff: " .. (M.inline and "on" or "off"))
  return 1
end

-- Inline ↔ side by side. Side by side is a mode: the baseline (what the inline diff compares
-- with) sits read-only on the left in Neovim's diff mode and follows whichever file the main
-- window shows, agent edits included. Toggling again closes it and brings the inline view back.
local split = { win = nil }

local function baseline(buf)
  local data = MiniDiff.get_buf_data(buf)
  if not (data and data.ref_text) then
    return nil
  end
  local lines = vim.split(data.ref_text, "\n", { plain = true })
  if lines[#lines] == "" then
    table.remove(lines)
  end
  return lines
end

-- Puts `buf`'s baseline in the left window (a file with none yet shows empty: all of it is new).
local function show_baseline(buf)
  local base = vim.api.nvim_create_buf(false, true)
  vim.api.nvim_buf_set_lines(base, 0, -1, false, baseline(buf) or {})
  vim.bo[base].bufhidden, vim.bo[base].modifiable, vim.bo[base].filetype = "wipe", false, vim.bo[buf].filetype
  vim.api.nvim_win_set_buf(split.win, base)
  vim.api.nvim_win_call(split.win, function()
    vim.cmd("diffthis")
  end)
  local data = MiniDiff.get_buf_data(buf)
  if data and data.overlay then
    MiniDiff.toggle_overlay(buf)
  end
  vim.cmd("diffthis")
end

function M.toggle_split()
  if split.win and vim.api.nvim_win_is_valid(split.win) then
    vim.api.nvim_win_close(split.win, true)
    split.win = nil
    vim.cmd("diffoff!")
    local data = MiniDiff.get_buf_data(0)
    if M.inline and data and not data.overlay then
      MiniDiff.toggle_overlay(0)
    end
    return
  end
  local buf = vim.api.nvim_get_current_buf()
  if not baseline(buf) then
    return vim.notify("No baseline to compare this file with")
  end
  local main = vim.api.nvim_get_current_win()
  vim.cmd("leftabove vsplit")
  split.win = vim.api.nvim_get_current_win()
  vim.api.nvim_set_current_win(main)
  show_baseline(buf)
end

-- Another file in the main window: the left side follows it (once its baseline has loaded).
vim.api.nvim_create_autocmd("BufEnter", {
  callback = function(ev)
    if not (split.win and vim.api.nvim_win_is_valid(split.win)) then
      return
    end
    if vim.api.nvim_get_current_win() == split.win or vim.bo[ev.buf].buftype ~= "" then
      return
    end
    vim.defer_fn(function()
      if split.win and vim.api.nvim_win_is_valid(split.win) and vim.api.nvim_get_current_buf() == ev.buf then
        show_baseline(ev.buf)
      end
    end, 300)
  end,
})

-- Accept all: what the repo holds now becomes the baseline, so the diff starts empty again.
-- Send to chat (Herdr desktop app): the agent pane in the same Herdr tab as this Neovim.
local function chat_terminal()
  local me = vim.env.HC_TERMINAL_ID
  local ok, ls = pcall(vim.json.decode, vim.fn.system({ "herdr-app", "ls" }), { luanil = { object = true } })
  if not me or not ok then
    return nil
  end
  for _, space in ipairs(ls.spaces or {}) do
    for _, tab in ipairs(space.tabs or {}) do
      local mine, agent = false, nil
      for _, t in ipairs(tab.terminals or {}) do
        if t.terminal == me then
          mine = true
        elseif t.app and not agent then
          agent = t.terminal
        end
      end
      if mine then
        return agent
      end
    end
  end
end

-- Pastes a reference (path:lines, plus the selected code) into the chat without submitting
-- it, and moves there so you can finish the message. `opts.file`: the whole file instead.
-- Goes through the clipboard: Herdr's paste is the only way to type without pressing Enter.
function M.send(opts)
  opts = opts or {}
  local path = vim.fn.expand("%:~:.")
  local mode = vim.fn.mode()
  local text
  if opts.file then
    text = path
  elseif mode:match("^[vV\22]") then
    local a, b = vim.fn.line("v"), vim.fn.line(".")
    if a > b then
      a, b = b, a
    end
    vim.api.nvim_feedkeys(vim.keycode("<Esc>"), "nx", false)
    local code = table.concat(vim.api.nvim_buf_get_lines(0, a - 1, b, false), "\n")
    text = ("%s:%d-%d\n```%s\n%s\n```\n"):format(path, a, b, vim.bo.filetype, code)
  else
    text = ("%s:%d"):format(path, vim.fn.line("."))
  end
  local chat = chat_terminal()
  if not chat then
    vim.notify("No agent pane in this Herdr tab", vim.log.levels.WARN)
    return
  end
  vim.fn.setreg("+", text .. " ")
  vim.system({ "herdr-app", "do", "pane.focus", "--terminal", chat }, {}, function()
    vim.system({ "herdr-app", "do", "terminal.paste" })
  end)
end

return M
