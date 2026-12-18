// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The app prompt templates: the trait, the catalog and the resolve.

use studio_states::Store;

/// One app prompt template: the stored key, the embedded default
/// and the variables the template expects.
pub(crate) trait Prompt: Sync {
    /// The stored key of the row.
    fn key(&self) -> &'static str;
    /// The embedded default, compiled from the md file.
    fn template(&self) -> &'static str;
    /// The template variables: the name and its description for the
    /// shell form.
    fn variables(&self) -> &'static [(&'static str, &'static str)];
    /// The tier: `true` — the text rides the system block of every
    /// chat send, only the stable keys substitute. The global
    /// context overrides; the task templates stay `false`.
    fn context(&self) -> bool {
        false
    }
}

// the catalog: one unit static per template, the constants name the
// call-site keys
pub(crate) static GLOBAL: super::global::GlobalPrompt = super::global::GlobalPrompt;
pub(crate) static TRANSLATE: super::translate::TranslatePrompt = super::translate::TranslatePrompt;
pub(crate) static SUMMARY: super::summary::SummaryPrompt = super::summary::SummaryPrompt;
pub(crate) static COMPRESS: super::compress::CompressPrompt = super::compress::CompressPrompt;
pub(crate) static CHAT_NAME: super::chat_name::ChatNamePrompt = super::chat_name::ChatNamePrompt;

/// The prompt of the key; an unknown key reads as `None`.
pub(crate) fn find(key: &str) -> Option<&'static dyn Prompt> {
    [
        &GLOBAL as &dyn Prompt,
        &TRANSLATE as &dyn Prompt,
        &SUMMARY as &dyn Prompt,
        &COMPRESS as &dyn Prompt,
        &CHAT_NAME as &dyn Prompt,
    ]
    .into_iter()
    .find(|prompt| prompt.key() == key)
}

/// The template variables of the key; an unknown key carries none.
pub fn prompt_variables(key: &str) -> &'static [(&'static str, &'static str)] {
    find(key).map(|prompt| prompt.variables()).unwrap_or(&[])
}

/// The embedded default of the key; an unknown key yields empty.
pub fn prompt_default(key: &str) -> &'static str {
    find(key).map(|prompt| prompt.template()).unwrap_or("")
}

/// The raw prompt text of the key: the stored text as is — empty
/// stays empty, `None` and a missing row read as the embedded
/// default. No substitution.
pub(crate) fn resolve_raw(store: &Store, key: &str) -> String {
    match studio_states::get_prompt_by_key(store, key) {
        Ok(Some(row)) => row.text.unwrap_or_else(|| prompt_default(key).to_string()),
        _ => prompt_default(key).to_string(),
    }
}

/// The prompt text of the key with the global keys substituted: the
/// context tier takes the stable keys only, the task variables of
/// the template win over the catalog. The call-site entry; the raw
/// text is served by `resolve_raw`.
pub(crate) fn resolve(store: &Store, key: &str) -> String {
    let text = resolve_raw(store, key);
    let prompt = find(key);
    let protected: Vec<&str> = prompt
        .map(|prompt| prompt.variables().iter().map(|(name, _)| *name).collect())
        .unwrap_or_default();
    super::global_keys::substitute(store, &text, prompt.is_some_and(|prompt| prompt.context()), &protected)
}
