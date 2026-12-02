-- Autocmds are automatically loaded on the VeryLazy event
-- Default autocmds that are always set: https://github.com/LazyVim/LazyVim/blob/main/lua/lazyvim/config/autocmds.lua
--
-- Add any additional autocmds here
-- with `vim.api.nvim_create_autocmd`
--
-- Or remove existing autocmds by their group name (which is prefixed with `lazyvim_` for the defaults)
-- e.g. vim.api.nvim_del_augroup_by_name("lazyvim_wrap_spell")

-- Live reload: when a file open here changes on disk (an agent edited it), its buffer reloads
-- right away instead of on the next focus. One watcher per loaded file, re-armed after each
-- change (`:h watch-file`): an atomic save replaces the file and ends the old watch, and the
-- pause groups a burst of writes into one reload. A buffer with unsaved edits asks first.
local watchers = {}

local function unwatch(buf)
  local w = watchers[buf]
  watchers[buf] = nil
  if w and not w:is_closing() then
    w:stop()
    w:close()
  end
end

local function watch(buf)
  unwatch(buf)
  local path = vim.api.nvim_buf_get_name(buf)
  if vim.bo[buf].buftype ~= "" or path == "" or not vim.uv.fs_stat(path) then
    return
  end
  local w = vim.uv.new_fs_event()
  if not w then
    return
  end
  watchers[buf] = w
  w:start(path, {}, function()
    if watchers[buf] ~= w then
      return
    end
    w:stop()
    vim.defer_fn(function()
      if watchers[buf] == w and vim.api.nvim_buf_is_loaded(buf) then
        vim.cmd("checktime " .. buf)
        watch(buf)
      end
    end, 150)
  end)
end

local live = vim.api.nvim_create_augroup("live_reload", {})
vim.api.nvim_create_autocmd({ "BufReadPost", "BufWritePost", "BufFilePost" }, {
  group = live,
  callback = function(ev)
    watch(ev.buf)
  end,
})
vim.api.nvim_create_autocmd("BufUnload", {
  group = live,
  callback = function(ev)
    unwatch(ev.buf)
  end,
})
for _, buf in ipairs(vim.api.nvim_list_bufs()) do
  if vim.api.nvim_buf_is_loaded(buf) then
    watch(buf)
  end
end
