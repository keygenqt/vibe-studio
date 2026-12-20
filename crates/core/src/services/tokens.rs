// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['misc']
// INFO: The cancel token registries of the running generations.

//! The cancel token registries of the running generations.

use std::collections::HashMap;
use std::sync::Arc;
use std::sync::Mutex;
use std::sync::OnceLock;

use studio_cluster::CancelToken;
use studio_cluster::ProviderTypeData;

/// The stream cancel scope: the local Ollama host cancels by the
/// provider+model pair, the cloud providers — per chat.
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub(crate) enum StreamKey {
    /// The provider+model pair — the global cancel scope of the local host.
    Model(String, String),
    /// The chat id — the per-chat cancel scope of a cloud provider.
    Chat(i32),
}

/// The cancel key of a chat stream: the local Ollama host — the
/// provider+model pair, the cloud providers — the chat.
pub(crate) fn stream_key(kind: ProviderTypeData, chat_id: i32, provider: &str, model: &str) -> StreamKey {
    match kind {
        ProviderTypeData::Ollama => StreamKey::Model(provider.to_string(), model.to_string()),
        _ => StreamKey::Chat(chat_id),
    }
}

/// The active stream tokens by their cancel scope. Abort handles
/// only: the truth about the running streams lives in the store —
/// the `Progress` rows.
pub(crate) fn stream_tokens() -> &'static Mutex<HashMap<StreamKey, Arc<CancelToken>>> {
    static TOKENS: OnceLock<Mutex<HashMap<StreamKey, Arc<CancelToken>>>> = OnceLock::new();
    TOKENS.get_or_init(|| Mutex::new(HashMap::new()))
}

/// Cancels the stream token of the key's scope, if it runs.
pub(crate) fn cancel_stream_token(key: &StreamKey) {
    if let Some(token) = stream_tokens().lock().expect("stream tokens poisoned").get(key) {
        token.cancel();
    }
}

/// A fresh cancel token for a new stream, Arc-shared with the registry.
pub(crate) fn stream_token() -> Arc<CancelToken> {
    Arc::new(CancelToken::new())
}

/// The active translation tokens by message id — a registry of its
/// own: a translation never cancels a chat answer stream.
pub(crate) fn translate_tokens() -> &'static Mutex<HashMap<i32, Arc<CancelToken>>> {
    static TOKENS: OnceLock<Mutex<HashMap<i32, Arc<CancelToken>>>> = OnceLock::new();
    TOKENS.get_or_init(|| Mutex::new(HashMap::new()))
}

/// Cancels the translation token of the message, if it runs.
pub(crate) fn cancel_translate_token(message_id: i32) {
    if let Some(token) = translate_tokens()
        .lock()
        .expect("translate tokens poisoned")
        .get(&message_id)
    {
        token.cancel();
    }
}

/// Cancels and drops the translation token of the message — the run
/// loses ownership and writes nothing.
pub(crate) fn drop_translate_token(message_id: i32) {
    cancel_translate_token(message_id);
    translate_tokens()
        .lock()
        .expect("translate tokens poisoned")
        .remove(&message_id);
}

/// The active summary tokens by message id — a registry of its own:
/// a summary never cancels a chat answer stream or a translation.
pub(crate) fn summary_tokens() -> &'static Mutex<HashMap<i32, Arc<CancelToken>>> {
    static TOKENS: OnceLock<Mutex<HashMap<i32, Arc<CancelToken>>>> = OnceLock::new();
    TOKENS.get_or_init(|| Mutex::new(HashMap::new()))
}

/// Cancels the summary token of the message, if it runs.
pub(crate) fn cancel_summary_token(message_id: i32) {
    if let Some(token) = summary_tokens()
        .lock()
        .expect("summary tokens poisoned")
        .get(&message_id)
    {
        token.cancel();
    }
}

/// Cancels and drops the summary token of the message — the run
/// loses ownership and writes nothing.
pub(crate) fn drop_summary_token(message_id: i32) {
    cancel_summary_token(message_id);
    summary_tokens()
        .lock()
        .expect("summary tokens poisoned")
        .remove(&message_id);
}
