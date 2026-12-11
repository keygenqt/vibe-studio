// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The code block action wire type, mirrored from studio-core.

use serde::Deserialize;

/// The operation of a clicked code block, as the shell sends it: the
/// mirror of the core enum.
#[derive(Debug, Clone, Copy, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum BlockAction {
    /// Write the block content as a new file.
    Create,
    /// Replace the old block's region in the file with the block content.
    Replace,
}

impl From<BlockAction> for studio_core::BlockAction {
    fn from(action: BlockAction) -> Self {
        match action {
            BlockAction::Create => Self::Create,
            BlockAction::Replace => Self::Replace,
        }
    }
}
