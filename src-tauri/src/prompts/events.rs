// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['prompts']
// INFO: The prompts block event binding.

use super::data::prompts_state::PromptsData;

use crate::events::EventKey;
use crate::events::EventPayload;

impl EventPayload for PromptsData {
    fn main(&self) -> EventKey {
        EventKey::Prompts
    }
    fn key(&self) -> &'static str {
        "prompts-update"
    }
}
