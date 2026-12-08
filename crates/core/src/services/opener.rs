// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-orlater
// TAGS: ['states']
// INFO: The OS opener: a stored attachment becomes a temp copy the desktop opens.

//! The OS opener: a stored attachment lands as a fresh temp copy
//! and opens with the desktop's default application — `open` on
//! macOS, `xdg-open` on Linux. Every open rewrites the copy: the
//! file shown is the one stored, never an edited leftover.

use std::collections::hash_map::DefaultHasher;
use std::hash::Hash as _;
use std::hash::Hasher as _;
use std::io::Write as _;
use std::path::Path;

use anyhow::Result;
use anyhow::anyhow;

use studio_states::ChatAttachmentBlob;
use studio_states::ChatAttachmentKind;

/// The temp root of the app's copies; the OS clears it on reboot.
const TEMP_DIR: &str = "vibe-studio/attachments";

/// The extension fallback of the sniffer's mime set: the desktop
/// picks the application by the extension, never by the content.
fn mime_extension(mime: &str) -> &'static str {
    match mime {
        "image/png" => "png",
        "image/jpeg" => "jpg",
        "image/gif" => "gif",
        "image/webp" => "webp",
        _ => "txt",
    }
}

/// The extension of the temp copy: the original name first, the
/// source path second, the mime fallback last; a url attachment
/// opens as text — the domain name parses as an extension.
fn extension(blob: &ChatAttachmentBlob) -> String {
    let of = |value: &str| {
        Path::new(value)
            .extension()
            .map(|ext| ext.to_string_lossy().into_owned())
            .filter(|ext| !ext.is_empty())
    };
    if blob.kind == ChatAttachmentKind::TextUrl {
        return "txt".to_string();
    }
    of(&blob.name)
        .or_else(|| blob.source.as_deref().and_then(of))
        .unwrap_or_else(|| mime_extension(&blob.mime).to_string())
}

/// Writes the stored bytes as a fresh temp copy and opens it with
/// the desktop's default application.
pub(crate) fn open_attachment(id: i32, blob: &ChatAttachmentBlob) -> Result<()> {
    let dir = std::env::temp_dir().join(TEMP_DIR);
    std::fs::create_dir_all(&dir)?;
    let path = dir.join(format!("att-{id}.{}", extension(blob)));
    std::fs::File::create(&path)?.write_all(&blob.data)?;
    spawn_opener(&path)
}

/// Writes the html text as a fresh temp page and opens it with the
/// desktop's default application — the default handler of `.html`.
pub(crate) fn open_html(text: &str) -> Result<()> {
    let dir = std::env::temp_dir().join(TEMP_DIR);
    std::fs::create_dir_all(&dir)?;
    // the content hash names the page: the same text rewrites its
    // file, two opened pages never overwrite each other
    let mut hasher = DefaultHasher::new();
    text.hash(&mut hasher);
    let path = dir.join(format!("page-{:016x}.html", hasher.finish()));
    std::fs::File::create(&path)?.write_all(text.as_bytes())?;
    spawn_opener(&path)
}

/// Spawns the opener without waiting: the child is reaped by a
/// detached thread — no zombie, no blocked command.
fn spawn_opener(path: &Path) -> Result<()> {
    // the platform opener: macOS `open`, everything else `xdg-open`
    // — the project ships on these two only
    let program = if std::env::consts::OS == "macos" {
        "open"
    } else {
        "xdg-open"
    };
    let mut child = std::process::Command::new(program)
        .arg(path)
        .spawn()
        .map_err(|error| anyhow!("Cannot open the file: {error}."))?;
    std::thread::spawn(move || {
        let _ = child.wait();
    });
    Ok(())
}
