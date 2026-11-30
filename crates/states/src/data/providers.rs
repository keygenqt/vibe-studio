// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The providers table: ProviderData and its Store access.

use anyhow::Result;
use anyhow::anyhow;
use diesel::prelude::*;

use crate::Store;

/// A configured LLM provider connection. `id` is `None` until the
/// row is stored — SQLite owns the id.
#[derive(Debug, Clone, PartialEq)]
pub struct ProviderData {
    /// Row id; `None` = not stored yet.
    pub id: Option<i32>,
    /// User-owned display name of the connection, e.g. "My Ollama".
    pub name: String,
    /// Provider kind as a plain string: "ollama", "deepseek", ...
    pub provider: String,
    /// API endpoint URL of the connection, e.g. "http://localhost:11434".
    pub host: String,
    /// API key for cloud providers; `None` = not needed (local Ollama).
    pub api_key: Option<String>,
    /// Project/folder id for providers that route by it (Yandex).
    pub project: Option<String>,
    /// Store-owned display order: written only by the reorder
    /// command, rides the row to the shell.
    pub position: i32,
}

diesel::table! {
    providers (id) {
        id -> Integer,
        name -> Text,
        provider -> Text,
        host -> Text,
        api_key -> Nullable<Text>,
        project -> Nullable<Text>,
        position -> Integer,
    }
}

/// The stored row as diesel reads it; mapped to `ProviderData` on
/// the way out.
#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = providers)]
struct ProviderRow {
    id: i32,
    name: String,
    provider: String,
    host: String,
    api_key: Option<String>,
    project: Option<String>,
    position: i32,
}

/// Insert or update values: the id is owned by SQLite, the position
/// stays out — inserts take the default 0, updates never touch it.
#[derive(Debug, Clone, Insertable, AsChangeset)]
#[diesel(table_name = providers)]
struct ProviderNewData {
    name: String,
    provider: String,
    host: String,
    api_key: Option<String>,
    project: Option<String>,
}

/// Maps the stored row to the public type: the id becomes `Some`.
impl From<ProviderRow> for ProviderData {
    fn from(row: ProviderRow) -> Self {
        ProviderData {
            id: Some(row.id),
            name: row.name,
            provider: row.provider,
            host: row.host,
            api_key: row.api_key,
            project: row.project,
            position: row.position,
        }
    }
}

/// Drops the id: insert and update values never carry it.
impl From<&ProviderData> for ProviderNewData {
    fn from(data: &ProviderData) -> Self {
        ProviderNewData {
            name: data.name.clone(),
            provider: data.provider.clone(),
            host: data.host.clone(),
            api_key: data.api_key.clone(),
            project: data.project.clone(),
        }
    }
}

impl Store {
    /// All configured providers in stored order: position first,
    /// untouched rows (default 0) above the dragged ones by id.
    pub(crate) fn get_providers(&self) -> Result<Vec<ProviderData>> {
        Ok(providers::table
            .order((providers::position.asc(), providers::id.desc()))
            .load::<ProviderRow>(&mut *self.lock())?
            .into_iter()
            .map(ProviderData::from)
            .collect())
    }

    /// Loads one provider by id.
    pub(crate) fn get_provider(&self, id: i32) -> Result<ProviderData> {
        self.find_by_id::<_, ProviderRow>(providers::table, id)?
            .map(ProviderData::from)
            .ok_or_else(|| anyhow!("Provider {id} not found."))
    }

    /// Inserts a new provider (`id = None`) or updates the one with
    /// the given id; returns the stored row.
    pub(crate) fn save_provider(&self, provider: &ProviderData) -> Result<ProviderData> {
        let values = ProviderNewData::from(provider);
        let row: ProviderRow = self.save(providers::table, provider.id, values)?;
        Ok(ProviderData::from(row))
    }

    /// Persists the display order: writes `position` 1..N in the
    /// given id order. Unknown ids write nothing, gaps stay — the
    /// order is relative, not dense.
    pub(crate) fn set_provider_positions(&self, ids: &[i32]) -> Result<()> {
        let mut conn = self.lock();
        conn.transaction::<(), anyhow::Error, _>(|conn| {
            for (index, id) in ids.iter().enumerate() {
                diesel::update(providers::table.find(*id))
                    .set(providers::position.eq((index + 1) as i32))
                    .execute(conn)?;
            }
            Ok(())
        })?;
        Ok(())
    }

    /// Deletes the provider with the given id, returns affected rows.
    pub(crate) fn delete_provider(&self, id: i32) -> Result<usize> {
        self.delete(providers::table, id)
    }
}
