// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The prompt row wire type, mirrored from studio-core.

use serde::Deserialize;
use serde::Serialize;

/// One template variable of a system prompt: the placeholder in the
/// md and its description for the form.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PromptVariableData {
    /// The variable name, without braces.
    pub name: String,
    /// The description of the variable, English.
    pub description: String,
}

/// A prompt served to the shell: the mirror of the core row, the
/// system rows carry the template facts — the variables and the
/// embedded default.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PromptData {
    /// Row id; `None` = not stored yet.
    pub id: Option<i32>,
    /// The unique key; the system keys carry the `app_` prefix.
    pub key: String,
    /// The template text; `None` on a system row = the embedded
    /// default answers, a stored text is used as is.
    pub text: Option<String>,
    /// The row kind: `system` | `custom`.
    pub kind: String,
    /// Store-owned display order; rides the row to the shell, the
    /// save never writes it.
    #[serde(default)]
    pub position: i32,
    /// The template variables of a system row; empty on a custom one.
    #[serde(default)]
    pub variables: Vec<PromptVariableData>,
    /// The embedded default of a system row; `None` on a custom one.
    #[serde(default)]
    pub default_text: Option<String>,
}

impl From<studio_core::PromptData> for PromptData {
    fn from(data: studio_core::PromptData) -> Self {
        let system = data.kind == studio_core::PromptKind::System;
        Self {
            id: data.id,
            key: data.key.clone(),
            text: data.text,
            kind: data.kind.as_str().to_string(),
            position: data.position,
            variables: if system {
                studio_core::prompt_variables(&data.key)
                    .iter()
                    .map(|(name, description)| PromptVariableData {
                        name: name.to_string(),
                        description: description.to_string(),
                    })
                    .collect()
            } else {
                Vec::new()
            },
            default_text: system.then(|| studio_core::prompt_default(&data.key).to_string()),
        }
    }
}

impl From<&PromptData> for studio_core::PromptData {
    fn from(data: &PromptData) -> Self {
        Self {
            id: data.id,
            key: data.key.clone(),
            text: data.text.clone(),
            kind: studio_core::PromptKind::from_value(&data.kind),
            position: data.position,
        }
    }
}
