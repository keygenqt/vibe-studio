// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['facts']
// INFO: The chat answer summary task: the prompt and the call.

//! The answer summary task: a brief plain-text digest of one model
//! answer, answered in the language of the text itself. The config
//! arrives with the call — the model's catalog defaults. The prompt
//! template arrives with the call too — `{text}` is replaced here.

use anyhow::Result;

use crate::data::CallParamsData;
use crate::data::ProviderTypeData;
use crate::data::StreamStatusData;
use crate::pub_call::call_prompt;

/// Summarizes one model answer; returns the trimmed summary with the
/// provider-reported token facts.
pub(crate) async fn call(
    prompt: &str,
    provider: ProviderTypeData,
    host: &str,
    api_key: Option<&str>,
    project: Option<&str>,
    model: &str,
    params: CallParamsData,
    text: &str,
) -> Result<(String, StreamStatusData)> {
    let (summary, stats) = call_prompt(
        provider,
        host,
        api_key,
        project,
        model,
        params,
        None,
        None,
        Vec::new(),
        &prompt.replace("{text}", text),
    )
    .await?;
    let summary = summary.trim().lines().next().unwrap_or("").trim();
    Ok((summary.to_owned(), stats))
}
