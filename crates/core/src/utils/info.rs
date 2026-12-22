// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['app', 'chat']
// INFO: The OS facts read: the user home folder.

use std::env;
use std::path::PathBuf;

/// The user home folder: `HOME` wins, the passwd record backs it up;
/// `None` when neither answers.
pub(crate) fn home() -> Option<PathBuf> {
    env::home_dir()
}
