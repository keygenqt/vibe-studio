// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The downloads saver: a code snippet lands in the user's Downloads.

//! The downloads saver: a fenced block lands in the user's
//! Downloads directory — the fence language becomes the extension,
//! a fresh copy never overwrites an existing file.

use std::io::Write as _;
use std::path::Path;
use std::path::PathBuf;

use anyhow::Result;

/// The download base name: the app prefix, the stamp names the moment.
const FILE_STEM: &str = "vs";

/// The fence names the language, the file wants its extension: the
/// aliases of one language land on one extension, the rest passes as
/// a plain token, junk opens as text.
fn extension(language: &str) -> String {
    let lower = language.to_ascii_lowercase();
    let canonical = match lower.as_str() {
        "rust" | "rs" => "rs",
        "golang" | "go" => "go",
        "python" | "py" => "py",
        "javascript" | "js" => "js",
        "jsx" => "jsx",
        "typescript" | "ts" => "ts",
        "tsx" => "tsx",
        "c++" | "cpp" => "cpp",
        "csharp" | "cs" => "cs",
        "kotlin" | "kt" => "kt",
        "ruby" | "rb" => "rb",
        "haskell" | "hs" => "hs",
        "erlang" | "erl" => "erl",
        "elixir" | "ex" | "exs" => "exs",
        "yaml" | "yml" => "yml",
        "markdown" | "md" => "md",
        "bash" | "sh" | "shell" | "zsh" => "sh",
        "batch" | "bat" | "cmd" => "bat",
        "docker" | "dockerfile" => "dockerfile",
        _ => lower.as_str(),
    };
    let pass = !canonical.is_empty() && canonical.len() <= 12 && canonical.chars().all(|c| c.is_ascii_alphanumeric());
    if pass { canonical.to_string() } else { "txt".to_string() }
}

/// Writes the text into the user's Downloads directory: the
/// date-time stamp keeps every download its own file —
/// `vs-2026-12-08_09-31-15.rs`; a same-second repeat gets the
/// browser suffix. Returns the written path.
pub(crate) fn text(dir: &Path, language: &str, text: &str) -> Result<PathBuf> {
    std::fs::create_dir_all(dir)?;
    let ext = extension(language);
    let stamp = chrono::Local::now().format("%Y-%m-%d_%H-%M-%S");
    let mut path = dir.join(format!("{FILE_STEM}-{stamp}.{ext}"));
    let mut n = 1;
    while path.exists() {
        path = dir.join(format!("{FILE_STEM}-{stamp} ({n}).{ext}"));
        n += 1;
    }
    std::fs::File::create(&path)?.write_all(text.as_bytes())?;
    Ok(path)
}
