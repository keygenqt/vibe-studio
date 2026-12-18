// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The global prompt key wire type, mirrored from studio-core.

use serde::Serialize;

/// One global prompt key served to the shell: the token the prompt
/// text may carry and the fact it substitutes at the call time.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GlobalPromptKeyData {
    /// The token name, without braces.
    pub name: String,
    /// The description of the key, English.
    pub description: String,
    /// `true` — stable, safe for the cached system block;
    /// `false` — per-send volatile.
    pub stable: bool,
}

impl From<&studio_core::GlobalPromptKey> for GlobalPromptKeyData {
    fn from(key: &studio_core::GlobalPromptKey) -> Self {
        Self {
            name: key.name.to_string(),
            description: key.description.to_string(),
            stable: key.stable,
        }
    }
}
