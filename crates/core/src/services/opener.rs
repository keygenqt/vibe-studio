// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-orlater
// TAGS: ['states']
// INFO: The OS opener: a stored attachment becomes a temp copy the desktop opens.

//! The OS opener: a stored attachment lands as a fresh temp copy
//! and opens with the desktop's default application — `open` on
//! macOS, `xdg-open` on Linux. Every open rewrites the copy: the
//! file shown is the one stored, never an edited leftover.

use std::collections::hash_map::DefaultHasher;
use std::ffi::OsStr;
use std::hash::Hash as _;
use std::hash::Hasher as _;
use std::io::Write as _;
use std::path::Path;
use std::path::PathBuf;

use anyhow::Result;
use anyhow::anyhow;

use crate::services::meta;
use crate::utils;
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

/// Opens the block in the user's IDE: the open VSCode wins, then
/// the open IDEA — its CLI points the resolved path at the
/// existing window. No open IDE, no CLI, no resolved path: the
/// content lands as a fresh temp copy and opens with the desktop's
/// default application. The state is untouched — no block event.
pub(crate) fn open_ide(path: &str, code: &str) -> Result<()> {
    let abs = meta::resolve_path(path);
    let vscode = vscode_open();
    let idea = idea_open();
    log::debug!(
        "ide open: raw [{path}], resolved [{}], vscode [{vscode}], idea [{idea}]",
        abs.as_deref().unwrap_or("-")
    );
    if let Some(abs) = abs {
        // candidates try in order until one spawns: an absolute miss
        // fails the spawn at once, a bare name rides the PATH search
        for (running, candidates) in [(vscode, vscode_candidates()), (idea, idea_candidates())] {
            if !running {
                continue;
            }
            for cli in candidates {
                if spawn_detached(&cli, Path::new(&abs)).is_ok() {
                    log::debug!("ide open: candidate {}", cli.display());
                    return Ok(());
                }
            }
        }
    }
    // nothing to point an IDE at: a fresh temp copy keeps the
    // default application away from the user's files
    let dir = std::env::temp_dir().join(TEMP_DIR);
    std::fs::create_dir_all(&dir)?;
    let mut hasher = DefaultHasher::new();
    code.hash(&mut hasher);
    let temp = dir.join(format!("snippet-{:016x}.{}", hasher.finish(), snippet_extension(path)));
    std::fs::File::create(&temp)?.write_all(code.as_bytes())?;
    spawn_opener(&temp)
}

/// VSCode is open with a window: on macOS a closed window leaves
/// the app running, the renderer lives only while a window does —
/// the windowless survivor counts as closed.
#[cfg(target_os = "macos")]
fn vscode_open() -> bool {
    pgrep(&["-f", r"Code Helper \(Renderer\)"])
}

/// VSCode is open with a window: the renderer lives only while a
/// window does — the shutdown tail of a closed window reads as closed.
#[cfg(not(target_os = "macos"))]
fn vscode_open() -> bool {
    std::process::Command::new("/usr/bin/pgrep")
        .args(["-ax", "code"])
        .output()
        .map(|out| {
            String::from_utf8_lossy(&out.stdout)
                .lines()
                .any(|line| line.contains("--type=renderer"))
        })
        .unwrap_or(false)
}

/// IDEA is open: its process is the JVM — the bracketed match
/// catches every install layout without the non-portable `-i`; the
/// IDE exits with its last window on both platforms.
fn idea_open() -> bool {
    pgrep(&["-f", "[Ii]ntelli[Jj]"])
}

/// One pgrep probe: the absolute binary — the release PATH is
/// minimal; a failed probe reads as not running.
fn pgrep(args: &[&str]) -> bool {
    std::process::Command::new("/usr/bin/pgrep")
        .args(args)
        .output()
        .map(|out| out.status.success())
        .unwrap_or(false)
}

/// The VSCode CLI candidates: absolute on macOS — the release PATH
/// misses the user bin dirs; the bare name on Linux — the spawn's
/// PATH search covers `/usr/bin/code`.
fn vscode_candidates() -> Vec<PathBuf> {
    if std::env::consts::OS == "macos" {
        [
            "/usr/local/bin/code",
            "/opt/homebrew/bin/code",
            "/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code",
        ]
        .iter()
        .map(PathBuf::from)
        .collect()
    } else {
        vec![PathBuf::from("code")]
    }
}

/// The IDEA CLI candidates: the Toolbox script first, the bundled
/// app binary second on macOS; the bare name on Linux.
fn idea_candidates() -> Vec<PathBuf> {
    if std::env::consts::OS == "macos" {
        let mut candidates = Vec::new();
        if let Some(home) = utils::home() {
            candidates.push(home.join("Library/Application Support/JetBrains/Toolbox/scripts/idea"));
        }
        candidates.push("/Applications/IntelliJ IDEA.app/Contents/MacOS/idea".into());
        candidates
    } else {
        vec![PathBuf::from("idea")]
    }
}

/// The temp snippet extension from the model-declared path: a plain
/// token passes, junk falls back to text.
fn snippet_extension(path: &str) -> String {
    let ext = Path::new(path)
        .extension()
        .map(|ext| ext.to_string_lossy().into_owned())
        .unwrap_or_default();
    let pass = !ext.is_empty() && ext.len() <= 12 && ext.chars().all(|c| c.is_ascii_alphanumeric());
    if pass { ext } else { "txt".to_string() }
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
    spawn_detached(program, path)
}

/// Spawns the program with one path argument, detached: the child
/// is reaped by a thread — no zombie, no blocked command.
fn spawn_detached(program: impl AsRef<OsStr>, path: &Path) -> Result<()> {
    let mut child = std::process::Command::new(program)
        .arg(path)
        .spawn()
        .map_err(|error| anyhow!("Cannot open the file: {error}."))?;
    std::thread::spawn(move || {
        let _ = child.wait();
    });
    Ok(())
}
