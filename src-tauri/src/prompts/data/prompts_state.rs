// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The fresh state of the prompts block, assembled by Rust for JS.

use serde::Serialize;

use studio_core::Store;

use super::prompt_data::PromptData;

/// The fresh state of the prompts block, returned by every mutation
/// of the block: Rust assembles it, JS renders it.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PromptsData {
    pub prompts: Vec<PromptData>,
}

impl PromptsData {
    /// Assembles the fresh state of the prompts block.
    pub(crate) fn new(store: &Store) -> Self {
        Self {
            prompts: studio_core::get_prompts(store)
                .into_iter()
                .map(PromptData::from)
                .collect(),
        }
    }
}
