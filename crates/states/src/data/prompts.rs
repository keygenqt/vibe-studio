// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The prompts table: PromptData and its Store access.

use anyhow::Result;
use anyhow::anyhow;
use diesel::prelude::*;

use crate::Store;

/// The prompt row kind. Serialized lowercase; an unknown stored
/// value reads as `Custom` — a broken row must not gain the app
/// protections.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PromptKind {
    /// The global context row: its text rides the system block of
    /// every chat send — the stable facts belong here.
    Global,
    /// A system row: the key and the kind are owned by the app, the
    /// text may be empty — the embedded default answers then.
    System,
    /// A user row: fully editable and deletable.
    Custom,
}

impl PromptKind {
    /// The string form stored in the `kind` column.
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Global => "global",
            Self::System => "system",
            Self::Custom => "custom",
        }
    }

    /// Parses the stored string; an unknown value falls back to `Custom`.
    pub fn from_value(value: &str) -> Self {
        match value {
            "global" => Self::Global,
            "system" => Self::System,
            _ => Self::Custom,
        }
    }
}

/// A prompt: a named text template of an app task (`app_*`) or a
/// user one. `id` is `None` until the row is stored — SQLite owns
/// the id.
#[derive(Debug, Clone, PartialEq)]
pub struct PromptData {
    /// Row id; `None` = not stored yet.
    pub id: Option<i32>,
    /// The unique key; the system keys carry the `app_` prefix.
    pub key: String,
    /// The template text; `None` on a system row = the embedded
    /// default answers, a stored text is used as is.
    pub text: Option<String>,
    /// The row kind.
    pub kind: PromptKind,
    /// Store-owned display order: written only by the reorder
    /// command, rides the row to the shell.
    pub position: i32,
}

diesel::table! {
    prompts (id) {
        id -> Integer,
        key -> Text,
        text -> Nullable<Text>,
        kind -> Text,
        position -> Integer,
    }
}

/// The stored row as diesel reads it; mapped to `PromptData` on
/// the way out.
#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = prompts)]
struct PromptRow {
    id: i32,
    key: String,
    text: Option<String>,
    kind: String,
    position: i32,
}

/// Insert values: the id is owned by SQLite, the position stays out
/// — inserts take the default 0. `AsChangeset` only satisfies the
/// generic `save` signature — update goes concrete.
#[derive(Debug, Clone, Insertable, AsChangeset)]
#[diesel(table_name = prompts)]
struct PromptNewData {
    key: String,
    text: Option<String>,
    kind: String,
}

/// Maps the stored row to the public type: the id becomes `Some`.
impl From<PromptRow> for PromptData {
    fn from(row: PromptRow) -> Self {
        PromptData {
            id: Some(row.id),
            key: row.key,
            text: row.text,
            kind: PromptKind::from_value(&row.kind),
            position: row.position,
        }
    }
}

/// Drops the id: insert values never carry it.
impl From<&PromptData> for PromptNewData {
    fn from(data: &PromptData) -> Self {
        PromptNewData {
            key: data.key.clone(),
            text: data.text.clone(),
            kind: data.kind.as_str().to_string(),
        }
    }
}

impl Store {
    /// All prompts in stored order: position first, untouched rows
    /// (default 0) above the dragged ones by id.
    pub(crate) fn get_prompts(&self) -> Result<Vec<PromptData>> {
        Ok(prompts::table
            .order((prompts::position.asc(), prompts::id.desc()))
            .load::<PromptRow>(&mut *self.lock())?
            .into_iter()
            .map(PromptData::from)
            .collect())
    }

    /// Loads one prompt by id.
    pub(crate) fn get_prompt(&self, id: i32) -> Result<PromptData> {
        self.find_by_id::<_, PromptRow>(prompts::table, id)?
            .map(PromptData::from)
            .ok_or_else(|| anyhow!("Prompt {id} not found."))
    }

    /// Loads one prompt by its key; a missing key reads as `None`.
    pub(crate) fn get_prompt_by_key(&self, key: &str) -> Result<Option<PromptData>> {
        Ok(prompts::table
            .filter(prompts::key.eq(key))
            .first::<PromptRow>(&mut *self.lock())
            .optional()?
            .map(PromptData::from))
    }

    /// Inserts a new prompt (`id = None`) or updates the one with
    /// the given id; returns the stored row. Update goes through
    /// the concrete setter tuple: `None` text writes NULL (the
    /// reset), the generic `AsChangeset` would silently skip it.
    pub(crate) fn save_prompt(&self, prompt: &PromptData) -> Result<PromptData> {
        match prompt.id {
            Some(id) => {
                diesel::update(prompts::table.find(id))
                    .set((
                        prompts::key.eq(prompt.key.clone()),
                        prompts::text.eq(prompt.text.clone()),
                        prompts::kind.eq(prompt.kind.as_str()),
                    ))
                    .execute(&mut *self.lock())?;
                self.get_prompt(id)
            }
            None => {
                let values = PromptNewData::from(prompt);
                let row: PromptRow = self.save(prompts::table, None, values)?;
                Ok(PromptData::from(row))
            }
        }
    }

    /// Persists the display order: writes `position` 1..N in the
    /// given id order. Unknown ids write nothing, gaps stay — the
    /// order is relative, not dense.
    pub(crate) fn set_prompt_positions(&self, ids: &[i32]) -> Result<()> {
        let mut conn = self.lock();
        conn.transaction::<(), anyhow::Error, _>(|conn| {
            for (index, id) in ids.iter().enumerate() {
                diesel::update(prompts::table.find(*id))
                    .set(prompts::position.eq((index + 1) as i32))
                    .execute(conn)?;
            }
            Ok(())
        })?;
        Ok(())
    }

    /// Deletes the prompt with the given id, returns affected rows.
    pub(crate) fn delete_prompt(&self, id: i32) -> Result<usize> {
        self.delete(prompts::table, id)
    }
}
