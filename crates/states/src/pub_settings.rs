// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['settings']
// INFO: The user preferences public surface.

//! The user preferences: the flat API over the `settings` table.

use anyhow::Result;

use crate::data::settings::SettingsData;
use crate::db::store::Store;

/// Loads the user preferences; a missing row falls back to `Default`.
pub fn get_settings(store: &Store) -> Result<SettingsData> {
    store.get_settings()
}

/// Persists the user preferences as the single row, returns it.
pub fn save_settings(store: &Store, settings: &SettingsData) -> Result<SettingsData> {
    store.save_settings(settings)
}
