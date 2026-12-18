// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The app prompt templates and the global keys: the trait, the catalog and the resolve.

//! The app prompt templates and the global keys: the trait, the
//! static catalog and the resolve — the stored override wins over
//! the embedded default.
//!
//! # Submodules
//!
//! - `prompt` — the `Prompt` trait, the catalog and the resolve.
//! - `global_keys` — the global prompt keys: the catalog and the substitution.
//! - `global` — `app_global`: the global rules of the app.
//! - `translate` — `app_translate`: the translation task.
//! - `summary` — `app_summary`: the answer summary task.
//! - `compress` — `app_compress`: the chat compression task.
//! - `chat_name` — `app_chat_name`: the chat naming task.

pub(crate) mod chat_name;
pub(crate) mod compress;
pub(crate) mod global;
pub(crate) mod global_keys;
pub(crate) mod prompt;
pub(crate) mod summary;
pub(crate) mod translate;
