// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['app']
// INFO: The app block module.

//! The app block: the shell actions and facts — no block state, no
//! event channel of its own.
//!
//! # Submodules
//!
//! - `commands` — the `#[tauri::command]` functions of the block.
//! - `data` — data types of the block served to the shell.

pub(crate) mod commands;
pub(crate) mod data;
