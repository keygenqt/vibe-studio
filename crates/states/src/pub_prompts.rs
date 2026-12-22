// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['prompts']
// INFO: The prompt rows, published as the flat API.

//! The prompt rows: the flat API over the `prompts` table.

use anyhow::Result;

use crate::data::prompts::PromptData;
use crate::db::store::Store;

/// All prompts in stored order.
pub fn get_prompts(store: &Store) -> Result<Vec<PromptData>> {
    store.get_prompts()
}

/// Loads one prompt by id.
pub fn get_prompt(store: &Store, id: i32) -> Result<PromptData> {
    store.get_prompt(id)
}

/// Loads one prompt by its key; a missing key reads as `None`.
pub fn get_prompt_by_key(store: &Store, key: &str) -> Result<Option<PromptData>> {
    store.get_prompt_by_key(key)
}

/// Inserts a new prompt (`id = None`) or updates the one with the given id; returns the stored row.
pub fn save_prompt(store: &Store, prompt: &PromptData) -> Result<PromptData> {
    store.save_prompt(prompt)
}

/// Persists the display order: the ids in the final order.
pub fn set_prompt_positions(store: &Store, ids: &[i32]) -> Result<()> {
    store.set_prompt_positions(ids)
}

/// Deletes the prompt with the given id, returns affected rows.
pub fn delete_prompt(store: &Store, id: i32) -> Result<usize> {
    store.delete_prompt(id)
}
