// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['prompts']
// INFO: The app_chat_name prompt: the chat naming task.

use super::prompt::Prompt;

/// The chat naming task template: `{language}` and `{previous}` are
/// replaced at the call site.
pub(crate) struct ChatNamePrompt;

impl Prompt for ChatNamePrompt {
    fn key(&self) -> &'static str {
        "app_chat_name"
    }

    fn template(&self) -> &'static str {
        include_str!("data/chat_name.md")
    }

    fn variables(&self) -> &'static [(&'static str, &'static str)] {
        &[
            ("language", "The language the title is written in"),
            ("previous", "The previous title to differ from"),
        ]
    }
}
