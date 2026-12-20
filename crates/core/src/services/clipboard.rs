// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['misc']
// INFO: Clipboard feature: text, files and images over clipboard-rs.

//! Clipboard I/O: text, file references and images, both directions.
//! Read priority: files → text → image.

use std::path::PathBuf;
use std::sync::Mutex;
use std::sync::OnceLock;

use anyhow::Result;
use base64::Engine as _;
use base64::engine::general_purpose::STANDARD as BASE64;
use clipboard_rs::Clipboard;
use clipboard_rs::ClipboardContext;
use clipboard_rs::RustImageData;
use clipboard_rs::common::RustImage;

use crate::data::ClipboardRead;

/// Sets the clipboard to plain text.
pub(crate) fn write_text(text: &str) -> Result<()> {
    with(|ctx| ctx.set_text(text.to_string()))?.map_err(|_| anyhow::anyhow!("Clipboard is not available."))?;
    Ok(())
}

/// Decodes base64 PNG and sets the clipboard image.
pub(crate) fn write_image(png: &str) -> Result<()> {
    let bytes = BASE64
        .decode(png.as_bytes())
        .map_err(|_| anyhow::anyhow!("Invalid image data."))?;
    let img = image::load_from_memory(&bytes).map_err(|_| anyhow::anyhow!("Invalid image data."))?;
    with(|ctx| ctx.set_image(RustImageData::from_dynamic_image(img)))?
        .map_err(|_| anyhow::anyhow!("Clipboard is not available."))?;
    Ok(())
}

/// Sets the clipboard to the file references.
pub(crate) fn write_files(paths: &[PathBuf]) -> Result<()> {
    with(|ctx| ctx.set_files(paths.iter().map(|path| path.to_string_lossy().into_owned()).collect()))?
        .map_err(|_| anyhow::anyhow!("Clipboard is not available."))?;
    Ok(())
}

/// Clears the system clipboard.
pub(crate) fn clear() -> Result<()> {
    with(|ctx| ctx.clear())?.map_err(|_| anyhow::anyhow!("Clipboard is not available."))?;
    Ok(())
}

/// Raw plain text from the clipboard, or `None` if unavailable.
pub(crate) fn read_text() -> Option<String> {
    with(|ctx| ctx.get_text().ok()).ok().flatten()
}

/// Image from the clipboard as base64-encoded PNG, or `None`.
pub(crate) fn read_image() -> Option<String> {
    with(|ctx| {
        let png = ctx.get_image().ok()?.to_png().ok()?;
        Some(BASE64.encode(png.get_bytes()))
    })
    .ok()
    .flatten()
}

/// File paths copied in a file manager — the native file list only.
pub(crate) fn read_files() -> Vec<PathBuf> {
    if let Ok(files) = with(|ctx| ctx.get_files().unwrap_or_default()) {
        let paths: Vec<PathBuf> = files.into_iter().map(PathBuf::from).collect();
        if !paths.is_empty() {
            return paths;
        }
    }
    Vec::new()
}

/// The clipboard content by priority: files → text → image. Pasted
/// text always stays text — only the native file list is files.
pub(crate) fn read_all() -> Option<ClipboardRead> {
    // a file manager puts a text twin (the file name) next to the
    // native file list — the files must win over the text
    let files = read_files();
    if !files.is_empty() {
        return Some(ClipboardRead::Files { paths: files });
    }
    if let Some(raw) = read_text() {
        if !raw.is_empty() {
            return Some(ClipboardRead::Text { text: raw });
        }
    }
    read_image().map(|png| ClipboardRead::Image { png })
}

/// Runs one clipboard operation on the shared context, created once
/// for the app's lifetime: on X11 and Wayland the buffer content
/// lives in the owner process — a context dropped after every call
/// takes the owner with it. A failed creation retries on the next call.
fn with<R>(op: impl FnOnce(&ClipboardContext) -> R) -> Result<R> {
    static CONTEXT: OnceLock<Mutex<Option<ClipboardContext>>> = OnceLock::new();
    let mut guard = CONTEXT
        .get_or_init(|| Mutex::new(None))
        .lock()
        .expect("clipboard mutex poisoned");
    if guard.is_none() {
        *guard = Some(ClipboardContext::new().map_err(|_| anyhow::anyhow!("Clipboard is not available."))?);
    }
    Ok(op(guard.as_ref().expect("just initialized")))
}
