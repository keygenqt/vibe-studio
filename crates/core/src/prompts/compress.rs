// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The app_compress prompt: the chat compression task.

use super::prompt::Prompt;

/// The chat compression task template: the conversation arrives as
/// the message history — no variables to substitute.
pub(crate) struct CompressPrompt;

impl Prompt for CompressPrompt {
    fn key(&self) -> &'static str {
        "app_compress"
    }

    fn template(&self) -> &'static str {
        include_str!("data/compress.md")
    }

    fn variables(&self) -> &'static [(&'static str, &'static str)] {
        &[]
    }
}
