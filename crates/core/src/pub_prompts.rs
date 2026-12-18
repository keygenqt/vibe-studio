// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The prompts block: the rows CRUD and the template resolve.

//! The prompts block functions: the rows CRUD with the validation
//! and the template resolve — the stored override wins over the
//! embedded default.

use anyhow::Result;

use studio_states::PromptData;
use studio_states::PromptKind;
use studio_states::Store;

// the reserved prefix of the system keys
const APP_PREFIX: &str = "app_";

/// All prompts in stored order; a store error yields an empty list
/// — loading never blocks the UI.
pub fn get_prompts(store: &Store) -> Vec<PromptData> {
    studio_states::get_prompts(store).unwrap_or_default()
}

/// Loads one prompt by id.
pub fn get_prompt(store: &Store, id: i32) -> Result<PromptData> {
    studio_states::get_prompt(store, id)
}

/// Validates and persists the prompt. The UI is not trusted: a blank
/// key is an error; a fresh row is always `custom`; the system rows
/// keep their key and kind — only the text is editable there, `None`
/// reads as the embedded default; a custom key must be unique and
/// must not take the reserved `app_` prefix, its text must be set
/// and not blank.
pub fn save_prompt(store: &Store, prompt: &PromptData) -> Result<PromptData> {
    if prompt.key.trim().is_empty() {
        anyhow::bail!("Key must not be blank.");
    }
    if !prompt
        .key
        .chars()
        .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_')
    {
        anyhow::bail!("The key must be lowercase letters, digits and _ only.");
    }
    let mut data = prompt.clone();
    match data.id {
        Some(id) => {
            let stored = studio_states::get_prompt(store, id)?;
            if stored.kind != PromptKind::Custom {
                data.key = stored.key.clone();
                data.kind = stored.kind;
            } else {
                data.kind = PromptKind::Custom;
            }
        }
        None => data.kind = PromptKind::Custom,
    }
    if data.kind == PromptKind::Custom {
        if data.key.starts_with(APP_PREFIX) {
            anyhow::bail!("The app_ key prefix is reserved.");
        }
        match &data.text {
            None => anyhow::bail!("Text must not be blank."),
            Some(text) if text.trim().is_empty() => anyhow::bail!("Text must not be blank."),
            _ => {}
        }
    }
    if let Some(row) = studio_states::get_prompt_by_key(store, &data.key)? {
        if row.id != data.id {
            anyhow::bail!("The key is already taken.");
        }
    }
    studio_states::save_prompt(store, &data)
}

/// Deletes the custom prompt by id; an app-owned prompt is an error.
pub fn delete_prompt(store: &Store, id: i32) -> Result<()> {
    if studio_states::get_prompt(store, id)?.kind != PromptKind::Custom {
        anyhow::bail!("A system prompt cannot be deleted.");
    }
    studio_states::delete_prompt(store, id)?;
    Ok(())
}

/// Persists the display order of the custom prompts: the ids in the
/// final order. A missing id or an app-owned row in the list is an
/// error — the app order is owned by the app.
pub fn set_prompt_positions(store: &Store, ids: &[i32]) -> Result<()> {
    for id in ids {
        if studio_states::get_prompt(store, *id)?.kind != PromptKind::Custom {
            anyhow::bail!("Only custom prompts can be reordered.");
        }
    }
    studio_states::set_prompt_positions(store, ids)
}

/// The prompt text of the key: the stored override when non-empty,
/// the embedded default otherwise. Raw — no substitution: the shell
/// inserts it as the user text, the send substitutes the keys.
pub fn resolve_prompt(store: &Store, key: &str) -> String {
    crate::prompts::prompt::resolve_raw(store, key)
}

/// The template variables of the key: the name with its description.
pub fn prompt_variables(key: &str) -> &'static [(&'static str, &'static str)] {
    crate::prompts::prompt::prompt_variables(key)
}

/// The embedded default of the key.
pub fn prompt_default(key: &str) -> &'static str {
    crate::prompts::prompt::prompt_default(key)
}

/// The global prompt keys catalog: the token names with their
/// descriptions and the stability tiers.
pub fn global_prompt_keys() -> &'static [crate::prompts::global_keys::GlobalPromptKey] {
    crate::prompts::global_keys::KEYS
}
