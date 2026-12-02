-- Keymaps are automatically loaded on the VeryLazy event
-- Default keymaps that are always set: https://github.com/LazyVim/LazyVim/blob/main/lua/lazyvim/config/keymaps.lua
-- Add any additional keymaps here
vim.keymap.set("n", "<leader>ww", ":w<CR>", { desc = "Save File", silent = true })
vim.keymap.set("n", "<leader>as", ":SupermavenToggle<CR>", { desc = "Toggle Supermaven" })
vim.keymap.set("n", "<leader>dt", ":e ~/.config/nvim/todos.md<CR>", { desc = "Edit TODOs" })

-- Herdr desktop setup (lua/pde.lua, ~/.local/bin/pde)
local pde = require("pde")
vim.keymap.set("n", "<leader>gv", pde.toggle_split, { desc = "Toggle Diff View: Inline / Split" })
vim.keymap.set("n", "<leader>gO", pde.open_changed, { desc = "Open Changed Files" })
