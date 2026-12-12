// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['facts']
// INFO: The chat compression task: the prompt and the call.

//! The chat compression task: the whole conversation compressed into
//! a context base for continuing the session. The config arrives
//! with the call — the model's catalog defaults. The prompt template
//! arrives with the call too — the conversation goes as the history.

use anyhow::Result;
use vibe_cluster::CancelToken;

use crate::data::CallParamsData;
use crate::data::ProviderTypeData;
use crate::data::StreamEventData;
use crate::data::StreamResultData;
use crate::pub_call::call_prompt_stream;

/// Streams the compression of one conversation into a context base:
/// the deltas go to `on_event` as they arrive, the aggregated answer
/// with the reasoning comes back. The conversation goes as the
/// prompt history.
pub(crate) async fn call_stream(
    prompt: &str,
    provider: ProviderTypeData,
    host: &str,
    api_key: Option<&str>,
    project: Option<&str>,
    model: &str,
    params: CallParamsData,
    history: Vec<(String, String, Vec<String>)>,
    cancel: &CancelToken,
    on_event: impl Fn(&StreamEventData) + Send + Sync + 'static,
) -> Result<StreamResultData> {
    call_prompt_stream(
        provider, host, api_key, project, model, params, None, None, history, prompt, cancel, on_event,
    )
    .await
}
