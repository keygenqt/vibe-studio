// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['prompts']
// INFO: The app_summary prompt: the answer summary task.

use super::prompt::Prompt;

/// The answer summary task template: `{text}` is replaced at the
/// call site.
pub(crate) struct SummaryPrompt;

impl Prompt for SummaryPrompt {
    fn key(&self) -> &'static str {
        "app_summary"
    }

    fn template(&self) -> &'static str {
        include_str!("data/summary.md")
    }

    fn variables(&self) -> &'static [(&'static str, &'static str)] {
        &[("text", "The text to summarize")]
    }
}
