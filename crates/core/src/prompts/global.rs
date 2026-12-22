// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['prompts']
// INFO: The app_global prompt template.

use super::prompt::Prompt;

/// The global rules of the app: prepended to every chat call. Grows
/// over time — the file carries the contract the model must follow.
pub(crate) struct GlobalPrompt;

impl Prompt for GlobalPrompt {
    fn key(&self) -> &'static str {
        "app_global"
    }

    fn template(&self) -> &'static str {
        include_str!("data/global.md")
    }

    fn variables(&self) -> &'static [(&'static str, &'static str)] {
        &[]
    }

    fn context(&self) -> bool {
        true
    }
}
