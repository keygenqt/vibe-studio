// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The prompts block commands: the rows CRUD and the reorder.

use tauri::State;
use tauri::WebviewWindow;

use studio_core::Store;

use super::data::global_prompt_key_data::GlobalPromptKeyData;
use super::data::prompt_data::PromptData;
use super::data::prompts_state::PromptsData;
use crate::events::OkEmit;

/// All prompts in stored order.
#[tauri::command]
pub fn get_prompts(store: State<Store>) -> Vec<PromptData> {
    studio_core::get_prompts(&store)
        .into_iter()
        .map(PromptData::from)
        .collect()
}

/// Loads one prompt by id.
#[tauri::command]
pub fn get_prompt(store: State<Store>, id: i32) -> Result<PromptData, String> {
    studio_core::get_prompt(&store, id)
        .map(PromptData::from)
        .map_err(|e| e.to_string())
}

/// The global prompt keys catalog: the static facts of the app, no
/// store, no state event.
#[tauri::command]
pub fn get_global_prompt_keys() -> Vec<GlobalPromptKeyData> {
    studio_core::global_prompt_keys()
        .iter()
        .map(GlobalPromptKeyData::from)
        .collect()
}

/// Validates and persists; `id: null` inserts, otherwise updates.
/// Emits the fresh state of the prompts block, returns the saved row.
#[tauri::command]
pub fn save_prompt(
    window: WebviewWindow,
    store: State<Store>,
    prompt: PromptData,
) -> Result<PromptData, String> {
    let saved = studio_core::save_prompt(&store, &studio_core::PromptData::from(&prompt))
        .map(PromptData::from)
        .map_err(|e| e.to_string())?;
    OkEmit(&window, PromptsData::new(&store))?;
    Ok(saved)
}

/// Deletes the custom prompt by id; emits and returns the fresh
/// state of the prompts block.
#[tauri::command]
pub fn delete_prompt(
    window: WebviewWindow,
    store: State<Store>,
    id: i32,
) -> Result<PromptsData, String> {
    studio_core::delete_prompt(&store, id).map_err(|e| e.to_string())?;
    OkEmit(&window, PromptsData::new(&store))
}

/// Persists the display order: the ids in the final order; emits
/// and returns the fresh state of the prompts block.
#[tauri::command]
pub fn set_prompt_positions(
    window: WebviewWindow,
    store: State<Store>,
    ids: Vec<i32>,
) -> Result<PromptsData, String> {
    studio_core::set_prompt_positions(&store, &ids).map_err(|e| e.to_string())?;
    OkEmit(&window, PromptsData::new(&store))
}
