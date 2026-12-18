// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: Data types of the prompts block served to the shell.

//! Data types of the prompts block served to the shell.
//!
//! # Submodules
//!
//! - `global_prompt_key_data` — `GlobalPromptKeyData`: the global
//!   prompt key wire type.
//! - `prompt_data` — `PromptData`: the prompt row wire type.
//! - `prompts_state` — `PromptsData`: the fresh state of the
//!   prompts block, returned by its mutations.

pub(crate) mod global_prompt_key_data;
pub(crate) mod prompt_data;
pub(crate) mod prompts_state;
