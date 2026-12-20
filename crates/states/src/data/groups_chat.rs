// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The groups_chat table: GroupChatData and its Store access.

use anyhow::Result;
use anyhow::anyhow;
use diesel::prelude::*;

use crate::Store;

/// A chat group: a named group of chats with its model and system
/// prompt. `id` is `None` until the row is stored — SQLite owns
/// the id.
#[derive(Debug, Clone, PartialEq)]
pub struct GroupChatData {
    /// Row id; `None` = not stored yet.
    pub id: Option<i32>,
    /// User-owned display name of the group.
    pub name: String,
    /// User-owned system prompt; `None` = not set yet, resolves to
    /// empty. Later summed with the model's own prompt.
    pub system_prompt: Option<String>,
    /// Id of the model the group runs on. The link is not guarded.
    // @todo: model link integrity (deletion of a referenced model) — a future task.
    pub model_id: i32,
    /// User-owned avatar icon name; `None` = the first letter.
    pub icon: Option<String>,
    /// User-owned icon color scheme key; `None` = the accent color.
    pub icon_color: Option<String>,
    /// Store-owned display order: written only by the reorder
    /// command, rides the row to the shell.
    pub position: i32,
    /// The count of the group's chats; not a column — filled by the
    /// reads, a fresh insert carries 0.
    pub chat_count: i32,
}

diesel::table! {
    groups_chat (id) {
        id -> Integer,
        name -> Text,
        system_prompt -> Nullable<Text>,
        model_id -> Integer,
        icon -> Nullable<Text>,
        icon_color -> Nullable<Text>,
        position -> Integer,
    }
}

/// The stored row as diesel reads it; mapped to `GroupChatData` on
/// the way out.
#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = groups_chat)]
struct GroupChatRow {
    id: i32,
    name: String,
    system_prompt: Option<String>,
    model_id: i32,
    icon: Option<String>,
    icon_color: Option<String>,
    position: i32,
}

/// Insert values: the id is owned by SQLite, the position stays out
/// — inserts take the default 0. `AsChangeset` only satisfies the
/// generic `save` signature — update goes concrete.
#[derive(Debug, Clone, Insertable, AsChangeset)]
#[diesel(table_name = groups_chat)]
struct GroupChatNewData {
    name: String,
    system_prompt: Option<String>,
    model_id: i32,
    icon: Option<String>,
    icon_color: Option<String>,
}

/// Maps the stored row to the public type: the id becomes `Some`.
impl From<GroupChatRow> for GroupChatData {
    fn from(row: GroupChatRow) -> Self {
        GroupChatData {
            id: Some(row.id),
            name: row.name,
            system_prompt: row.system_prompt,
            model_id: row.model_id,
            icon: row.icon,
            icon_color: row.icon_color,
            position: row.position,
            chat_count: 0,
        }
    }
}

/// Drops the id: insert values never carry it.
impl From<&GroupChatData> for GroupChatNewData {
    fn from(data: &GroupChatData) -> Self {
        GroupChatNewData {
            name: data.name.clone(),
            system_prompt: data.system_prompt.clone(),
            model_id: data.model_id,
            icon: data.icon.clone(),
            icon_color: data.icon_color.clone(),
        }
    }
}

impl Store {
    /// All chat groups in stored order: position first, untouched
    /// rows (default 0) above the dragged ones by id. The chat
    /// counts ride along from one GROUP BY query.
    pub(crate) fn get_groups_chat(&self) -> Result<Vec<GroupChatData>> {
        let mut conn = self.lock();
        let counts = Self::count_group_chats(&mut *conn)?;
        Ok(groups_chat::table
            .order((groups_chat::position.asc(), groups_chat::id.desc()))
            .load::<GroupChatRow>(&mut *conn)?
            .into_iter()
            .map(|row| {
                let mut data = GroupChatData::from(row);
                data.chat_count = counts.get(&data.id.expect("stored group id")).copied().unwrap_or(0);
                data
            })
            .collect())
    }

    /// Loads one group by id, with its chat count.
    pub(crate) fn get_group_chat(&self, id: i32) -> Result<GroupChatData> {
        let mut data = self
            .find_by_id::<_, GroupChatRow>(groups_chat::table, id)?
            .map(GroupChatData::from)
            .ok_or_else(|| anyhow!("Group chat {id} not found."))?;
        let mut conn = self.lock();
        data.chat_count = Self::count_group_chats(&mut *conn)?
            .get(&id)
            .copied()
            .unwrap_or(0);
        Ok(data)
    }

    /// Inserts a new group (`id = None`) or updates the one with the
    /// given id; returns the stored row. Update goes through the
    /// concrete setter tuple: `None` fields write NULL, the generic
    /// `AsChangeset` would silently skip them.
    pub(crate) fn save_group_chat(&self, group_chat: &GroupChatData) -> Result<GroupChatData> {
        match group_chat.id {
            Some(id) => {
                diesel::update(groups_chat::table.find(id))
                    .set((
                        groups_chat::name.eq(group_chat.name.clone()),
                        groups_chat::system_prompt.eq(group_chat.system_prompt.clone()),
                        groups_chat::model_id.eq(group_chat.model_id),
                        groups_chat::icon.eq(group_chat.icon.clone()),
                        groups_chat::icon_color.eq(group_chat.icon_color.clone()),
                    ))
                    .execute(&mut *self.lock())?;
                self.get_group_chat(id)
            }
            None => {
                let values = GroupChatNewData::from(group_chat);
                let row: GroupChatRow = self.save(groups_chat::table, None, values)?;
                Ok(GroupChatData::from(row))
            }
        }
    }

    /// Persists the display order: writes `position` 1..N in the
    /// given id order. Unknown ids write nothing, gaps stay — the
    /// order is relative, not dense.
    pub(crate) fn set_group_chat_positions(&self, ids: &[i32]) -> Result<()> {
        let mut conn = self.lock();
        conn.transaction::<(), anyhow::Error, _>(|conn| {
            for (index, id) in ids.iter().enumerate() {
                diesel::update(groups_chat::table.find(*id))
                    .set(groups_chat::position.eq((index + 1) as i32))
                    .execute(conn)?;
            }
            Ok(())
        })?;
        Ok(())
    }

    /// Deletes the group with the given id, returns affected rows.
    pub(crate) fn delete_group_chat(&self, id: i32) -> Result<usize> {
        self.delete(groups_chat::table, id)
    }
}
