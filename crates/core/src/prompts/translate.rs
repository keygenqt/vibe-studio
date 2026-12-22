// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['prompts']
// INFO: The app_translate prompt: the translation task.

use super::prompt::Prompt;

/// The translation task template: `{language}` is replaced at the
/// call site.
pub(crate) struct TranslatePrompt;

impl Prompt for TranslatePrompt {
    fn key(&self) -> &'static str {
        "app_translate"
    }

    fn template(&self) -> &'static str {
        include_str!("data/translate.md")
    }

    fn variables(&self) -> &'static [(&'static str, &'static str)] {
        &[("language", "The language the text is translated into")]
    }
}
