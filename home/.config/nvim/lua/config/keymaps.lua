-- Keymaps are automatically loaded on the VeryLazy event
-- Default keymaps that are always set: https://github.com/LazyVim/LazyVim/blob/main/lua/lazyvim/config/keymaps.lua
-- Add any additional keymaps here
vim.keymap.set("n", "<leader>ww", ":w<CR>", { desc = "Save File", silent = true })
vim.keymap.set("n", "<leader>as", ":SupermavenToggle<CR>", { desc = "Toggle Supermaven" })
vim.keymap.set("n", "<leader>dt", ":e ~/.config/nvim/todos.md<CR>", { desc = "Edit TODOs" })

-- Follow mode: files an agent edits open here (lua/follow.lua, ~/.local/bin/nvim-follow)
local follow = require("follow")
vim.keymap.set("n", "<leader>aF", follow.toggle, { desc = "Toggle Follow Agent Edits" })
vim.keymap.set("n", "<leader>ba", follow.close, { desc = "Close Agent Buffers" })
vim.keymap.set("n", "<leader>gv", follow.toggle_split, { desc = "Toggle Diff View: Inline / Split" })
vim.keymap.set("n", "<leader>gO", follow.open_changed, { desc = "Open Changed Files" })
