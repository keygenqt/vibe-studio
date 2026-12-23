// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['workspace']
// INFO: The shell environment public surface.

//! The shell environment: the flat API over the `workspace` table.

use anyhow::Result;

use crate::data::workspace::WorkspaceData;
use crate::db::store::Store;

/// Loads the shell environment; a missing row falls back to `Default`.
pub fn get_workspace(store: &Store) -> Result<WorkspaceData> {
    store.get_workspace()
}

/// Persists the shell environment as the single row, returns it.
pub fn save_workspace(store: &Store, workspace: &WorkspaceData) -> Result<WorkspaceData> {
    store.save_workspace(workspace)
}
