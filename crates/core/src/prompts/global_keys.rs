// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['prompts']
// INFO: The global prompt keys catalog.

//! The global prompt keys: the system facts a prompt may carry as
//! `{name}` tokens — the catalog for the shell forms and the
//! substitution run at the call time, never stored.

use studio_states::Store;

use crate::utils;

/// One global prompt key: the token name, its description for the
/// shell form and the stability tier.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct GlobalPromptKey {
    /// The token name, without braces.
    pub name: &'static str,
    /// The description of the key, English.
    pub description: &'static str,
    /// `true` — changes at most once a day, safe for the cached
    /// system block; `false` — per-send volatile, the user tier only.
    pub stable: bool,
}

/// The catalog in display order: the stable keys first, the
/// volatile ones close it.
pub(crate) static KEYS: &[GlobalPromptKey] = &[
    GlobalPromptKey {
        name: "os",
        description: "The operating system name",
        stable: true,
    },
    GlobalPromptKey {
        name: "arch",
        description: "The CPU architecture",
        stable: true,
    },
    GlobalPromptKey {
        name: "dir_home",
        description: "The user home directory",
        stable: true,
    },
    GlobalPromptKey {
        name: "locale",
        description: "The system locale, like ru-RU",
        stable: true,
    },
    GlobalPromptKey {
        name: "date",
        description: "The current date, YYYY-MM-DD",
        stable: true,
    },
    GlobalPromptKey {
        name: "language",
        description: "The interface language of the app",
        stable: false,
    },
    GlobalPromptKey {
        name: "datetime",
        description: "The current date and time",
        stable: false,
    },
];

/// Replaces every `{name}` token of the catalog with its value. The
/// stable tier only on `stable_only` — the cached system block; the
/// `protected` names pass untouched — the task variables win. The
/// unknown tokens stay as written.
pub(crate) fn substitute(store: &Store, text: &str, stable_only: bool, protected: &[&str]) -> String {
    let mut out = text.to_string();
    for key in KEYS {
        if (stable_only && !key.stable) || protected.contains(&key.name) {
            continue;
        }
        let token = format!("{{{}}}", key.name);
        // the check first: an absent token never reads the settings
        if out.contains(&token) {
            out = out.replace(&token, &value(store, key.name));
        }
    }
    out
}

/// The live value of one key of the catalog.
fn value(store: &Store, name: &str) -> String {
    match name {
        "os" => std::env::consts::OS.to_string(),
        "arch" => std::env::consts::ARCH.to_string(),
        "dir_home" => utils::home().map(|path| path.display().to_string()).unwrap_or_default(),
        "locale" => sys_locale::get_locale().unwrap_or_default(),
        "date" => chrono::Local::now().format("%Y-%m-%d").to_string(),
        "datetime" => chrono::Local::now().format("%Y-%m-%dT%H:%M:%S").to_string(),
        "language" => utils::locale_language(&studio_states::get_settings(store).unwrap_or_default().appearance_locale)
            .to_string(),
        _ => String::new(),
    }
}
