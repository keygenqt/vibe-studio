// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: Attachment preparation: the UI input becomes draft facts, stored rows and prompt parts.

//! Attachment preparation: the untrusted UI input is read, sniffed
//! and validated into the draft facts, the rows ready to store and
//! the prompt parts. The files are classified by content, never by
//! extension.

use std::collections::HashSet;
use std::path::Path;
use std::path::PathBuf;

use anyhow::Result;
use anyhow::anyhow;
use base64::Engine as _;
use base64::engine::general_purpose::STANDARD as BASE64;
use std::io::Read as _;

use studio_states::ChatAttachmentBlob;
use studio_states::ChatAttachmentKind;
use studio_states::ChatAttachmentNewData;
use studio_states::ChatHistoryData;
use studio_states::Store;

/// The binary sniff window: a NUL byte here marks a binary file.
const SNIFF_WINDOW: usize = 8 * 1024;

/// One attached file as the shell sends it: a disk path, or a
/// clipboard image as base64 PNG.
#[derive(Debug, Clone, serde::Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum ChatAttachmentInput {
    /// A file on disk.
    File {
        /// The absolute path.
        path: PathBuf,
    },
    /// An image from the clipboard.
    Image {
        /// The image bytes, base64-encoded PNG.
        png: String,
    },
}

/// The draft facts of one file: the path as sent, the image MIME by
/// the header sniff, the byte size, the content verdict.
#[derive(Debug)]
pub struct AttachmentItemData {
    /// The absolute path as sent.
    pub path: String,
    /// The image MIME by the header sniff; `None` = not an image.
    pub mime: Option<String>,
    /// The size on disk, bytes.
    pub size: i64,
    /// The content is sendable: an image by the magic bytes or a
    /// text by the window sniff.
    pub supported: bool,
}

/// The attachment caps of one send, resolved from the settings: a
/// bigger file is rejected at once, the total is checked after
/// every file.
#[derive(Debug, Clone, Copy)]
pub(crate) struct AttachmentLimits {
    /// The cap per one attachment, bytes.
    pub size_max: usize,
    /// The cap on the attachments of one send together, bytes.
    pub total_max: usize,
}

/// The prompt parts built from the validated attachments: the text
/// files inlined under their full paths, the images as base64 strings
/// with their facts inlined next to them.
#[derive(Debug, Default)]
pub(crate) struct PreparedAttachments {
    /// The rows ready to store with the user message.
    pub rows: Vec<ChatAttachmentNewData>,
    /// The ready prompt blocks: the text files and the image facts,
    /// appended after the user text.
    pub blocks: Vec<String>,
    /// The base64 images for a vision model.
    pub images: Vec<String>,
    /// The stored bytes together — checked against the total cap.
    pub total: usize,
}

/// Reads, classifies and validates every attachment. All-or-nothing:
/// one unsupported file fails the whole send with the names listed.
/// A directory input expands into its files recursively; the bytes
/// of one send are capped together. The files are identified by
/// their direct paths: a file already in the send is not
/// duplicated, a file gone from disk is silently skipped.
pub(crate) fn prepare(attachments: &[ChatAttachmentInput], limits: AttachmentLimits) -> Result<PreparedAttachments> {
    let mut prepared = PreparedAttachments::default();
    let mut rejected: Vec<String> = Vec::new();
    let mut seen: HashSet<PathBuf> = HashSet::new();
    for input in attachments {
        match input {
            ChatAttachmentInput::File { path } => {
                // a dropped directory expands into its files, each
                // through the usual validation — no special path
                if std::fs::metadata(path).map(|meta| meta.is_dir()).unwrap_or(false) {
                    let name = path
                        .file_name()
                        .map(|name| name.to_string_lossy().into_owned())
                        .unwrap_or_else(|| "directory".to_string());
                    let mut files = Vec::new();
                    expand_dir(path, &mut files).map_err(|_| anyhow!("File cannot be read: {name}."))?;
                    for file in files {
                        prepare_file(&file, limits, &mut seen, &mut prepared, &mut rejected)?;
                    }
                } else {
                    prepare_file(path, limits, &mut seen, &mut prepared, &mut rejected)?;
                }
            }
            ChatAttachmentInput::Image { png } => {
                let name = format!(
                    "image-{}.png",
                    std::time::SystemTime::now()
                        .duration_since(std::time::UNIX_EPOCH)
                        .map(|d| d.as_millis())
                        .unwrap_or(0)
                );
                prepare_image(&name, png, limits, &mut prepared, &mut rejected)?;
            }
        }
    }
    if rejected.is_empty() {
        Ok(prepared)
    } else {
        Err(anyhow!("Unsupported file type: {}.", rejected.join(", ")))
    }
}

/// Collects the files of a directory tree, depth-first in name order;
/// symlinked directories are skipped — no loops, no escapes.
fn expand_dir(dir: &Path, files: &mut Vec<PathBuf>) -> Result<()> {
    let mut entries: Vec<std::fs::DirEntry> = std::fs::read_dir(dir)?.collect::<std::io::Result<Vec<_>>>()?;
    entries.sort_by_key(|entry| entry.file_name());
    for entry in entries {
        // hidden files and directories stay out of the tree
        if entry.file_name().to_string_lossy().starts_with('.') {
            continue;
        }
        // `file_type` does not follow symlinks
        if entry.file_type()?.is_dir() {
            expand_dir(&entry.path(), files)?;
        } else {
            files.push(entry.path());
        }
    }
    Ok(())
}

/// The draft items of the dropped paths: the shell's view of what
/// the send will carry. A directory expands into its files like at
/// the send; a path that cannot be resolved on disk is skipped; the
/// direct path is the identity — one file lands once.
pub(crate) fn items(paths: &[String]) -> Vec<AttachmentItemData> {
    let mut seen: HashSet<PathBuf> = HashSet::new();
    let mut resolved: Vec<AttachmentItemData> = Vec::new();
    for path in paths {
        // a dropped directory expands into its files, each
        // through the usual facts — no special path
        if std::fs::metadata(path).map(|meta| meta.is_dir()).unwrap_or(false) {
            let mut files = Vec::new();
            if expand_dir(Path::new(path), &mut files).is_err() {
                continue;
            }
            for file in files {
                item(&file, &mut seen, &mut resolved);
            }
        } else {
            item(Path::new(path), &mut seen, &mut resolved);
        }
    }
    resolved
}

/// One file's draft facts: skipped when its direct path is already
/// taken or cannot be resolved on disk.
fn item(path: &Path, seen: &mut HashSet<PathBuf>, resolved: &mut Vec<AttachmentItemData>) {
    let Ok(direct) = std::fs::canonicalize(path) else {
        // gone or unresolvable on disk: the draft goes on without it
        return;
    };
    // the direct path is the identity: the same file through its
    // directory or an earlier entry lands once
    if !seen.insert(direct) {
        return;
    }
    let Ok(meta) = std::fs::metadata(path) else {
        return;
    };
    let full = path.to_string_lossy().into_owned();
    let (mime, supported) = sniff_item(&full);
    resolved.push(AttachmentItemData {
        path: full,
        mime,
        size: meta.len() as i64,
        supported,
    });
}

/// The draft facts of the sniff window: the image MIME by the magic
/// bytes, the text verdict over the window — one open serves both.
/// A file that cannot be read arrives unsupported.
fn sniff_item(path: &str) -> (Option<String>, bool) {
    let Ok(mut file) = std::fs::File::open(path) else {
        return (None, false);
    };
    let mut window = vec![0u8; SNIFF_WINDOW];
    let Ok(read) = file.read(&mut window) else {
        return (None, false);
    };
    window.truncate(read);
    if let Some(mime) = sniff_mime(&window) {
        return (Some(mime.to_string()), true);
    }
    // a multibyte character cut by the window end is an artifact of
    // the sniff: an incomplete tail sequence stays text, an invalid
    // byte anywhere fails the check
    let end = match std::str::from_utf8(&window) {
        Ok(_) => window.len(),
        Err(error) if error.error_len().is_none() => error.valid_up_to(),
        Err(_) => return (None, false),
    };
    (None, is_text(&window[..end]))
}

/// Reads and classifies one file from disk; the name comes from the
/// path. The direct path is the identity: a file already in the send
/// or gone from disk is skipped. A read failure names the file —
/// unsupported content is the only rejection path left.
fn prepare_file(
    path: &PathBuf,
    limits: AttachmentLimits,
    seen: &mut HashSet<PathBuf>,
    prepared: &mut PreparedAttachments,
    rejected: &mut Vec<String>,
) -> Result<()> {
    let name = path
        .file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_else(|| "file".to_string());
    let direct = match std::fs::canonicalize(path) {
        Ok(direct) => direct,
        // the file is gone from disk: the send goes on without it
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(()),
        Err(_) => anyhow::bail!("File cannot be read: {name}."),
    };
    // the direct path is the identity: the same file through its
    // directory or an earlier entry lands once
    if !seen.insert(direct) {
        return Ok(());
    }
    let full = path.to_string_lossy().into_owned();
    let bytes = read_capped(path, &name, limits)?;
    prepare_bytes(&name, Some(&full), &bytes, limits, prepared, rejected)?;
    Ok(())
}

/// Decodes the clipboard PNG and classifies the bytes.
fn prepare_image(
    name: &str,
    png: &str,
    limits: AttachmentLimits,
    prepared: &mut PreparedAttachments,
    rejected: &mut Vec<String>,
) -> Result<()> {
    match BASE64.decode(png.as_bytes()) {
        Ok(bytes) => prepare_bytes(name, None, &bytes, limits, prepared, rejected),
        Err(_) => {
            rejected.push(name.to_string());
            Ok(())
        }
    }
}

/// One content decision: an image by its magic bytes, a text by the
/// sniff, anything else is rejected.
fn prepare_bytes(
    name: &str,
    path: Option<&str>,
    bytes: &[u8],
    limits: AttachmentLimits,
    prepared: &mut PreparedAttachments,
    rejected: &mut Vec<String>,
) -> Result<()> {
    if bytes.len() > limits.size_max {
        rejected.push(name.to_string());
        return Ok(());
    }
    match sniff_mime(bytes) {
        Some(mime) => {
            let source = path.map(String::from);
            prepared
                .blocks
                .push(render_image(source.as_deref().unwrap_or(name), mime, bytes.len()));
            prepared.images.push(BASE64.encode(bytes));
            prepared.rows.push(ChatAttachmentNewData {
                name: name.to_string(),
                source,
                kind: ChatAttachmentKind::Image,
                mime: mime.to_string(),
                size: bytes.len() as i32,
                data: bytes.to_vec(),
            });
            prepared.total += bytes.len();
        }
        None if is_text(bytes) => {
            let source = path.map(String::from);
            prepared.blocks.push(render_inline(
                source.as_deref().expect("file text carries its path"),
                "text/plain",
                bytes.len(),
                std::str::from_utf8(bytes).expect("utf-8 checked"),
            ));
            prepared.rows.push(ChatAttachmentNewData {
                name: name.to_string(),
                source,
                kind: ChatAttachmentKind::Text,
                mime: "text/plain".to_string(),
                size: bytes.len() as i32,
                data: bytes.to_vec(),
            });
            prepared.total += bytes.len();
        }
        None => rejected.push(name.to_string()),
    }
    // the whole send dies over the total cap — nothing is stored
    if prepared.total > limits.total_max {
        anyhow::bail!("Attachments are too large.");
    }
    Ok(())
}

/// The MIME type of the four image formats the providers accept.
pub(crate) fn sniff_mime(bytes: &[u8]) -> Option<&'static str> {
    if bytes.starts_with(b"\x89PNG\r\n\x1a\n") {
        Some("image/png")
    } else if bytes.starts_with(b"\xFF\xD8\xFF") {
        Some("image/jpeg")
    } else if bytes.starts_with(b"GIF87a") || bytes.starts_with(b"GIF89a") {
        Some("image/gif")
    } else if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        Some("image/webp")
    } else {
        None
    }
}

/// A text file: no NUL byte in the sniff window and valid UTF-8.
fn is_text(bytes: &[u8]) -> bool {
    !bytes.iter().take(SNIFF_WINDOW).any(|&byte| byte == 0) && std::str::from_utf8(bytes).is_ok()
}

/// Reads the file, refusing anything over the cap before touching
/// the memory; the failures carry the file name.
fn read_capped(path: &PathBuf, name: &str, limits: AttachmentLimits) -> Result<Vec<u8>> {
    let metadata = std::fs::metadata(path).map_err(|_| anyhow!("File cannot be read: {name}."))?;
    if metadata.len() as usize > limits.size_max {
        anyhow::bail!("File is too large: {name}.");
    }
    Ok(std::fs::read(path).map_err(|_| anyhow!("File cannot be read: {name}."))?)
}

/// One text file in the prompt: the header carries the facts — the
/// full path, mime, size — the content raw, no fence, nothing to
/// break out of.
pub(crate) fn render_inline(path: &str, mime: &str, size: usize, content: &str) -> String {
    format!("\n\n[{path}, {mime}, {size} bytes]\n{content}\n")
}

/// One image attachment in the prompt: the path (the name for a
/// clipboard image) with its facts — mime and size, no bytes.
pub(crate) fn render_image(path: &str, mime: &str, size: usize) -> String {
    format!("\n\n[{path}, {mime}, {size} bytes]")
}

/// Replaces every occurrence of the given links in the text with its
/// ready block — the model prompt and the message copy read the same
/// expansion. Each splice lands under the seam rule of the assembly.
/// The text without links passes as is.
pub(crate) fn expand_urls(text: &str, links: &[(String, String)]) -> String {
    // the marks come from the original text: a page citing another
    // link stays text — the expansion never runs over its own output
    let mut marks: Vec<(usize, usize, &str, &str)> = Vec::new();
    for (url, block) in links {
        let mut from = 0;
        while let Some(idx) = text[from..].find(url.as_str()) {
            marks.push((from + idx, from + idx + url.len(), url, block));
            from += idx + url.len();
        }
    }
    // at one position the longer link wins: a prefix must not eat
    // its own longer match
    marks.sort_by(|a, b| a.0.cmp(&b.0).then((b.1 - b.0).cmp(&(a.1 - a.0))));
    let mut content = String::with_capacity(text.len());
    let mut cursor = 0;
    for (start, end, _url, block) in marks {
        if start < cursor {
            continue;
        }
        content.push_str(&text[cursor..start]);
        seam(&mut content);
        content.push_str(block);
        cursor = end;
    }
    content.push_str(&text[cursor..]);
    content
}

/// The prompt assembly point of the crate: the base text with its
/// url blocks expanded in place, the ready blocks appended after.
/// The seams live here: every join trims the newline run of the
/// accumulated tail, the part opens with its own separator — a seam
/// lands on one blank line, never a stack. The interiors pass
/// untouched: the user text and the file and page contents keep
/// their newlines byte for byte. The prompt carries no trailing
/// newline.
pub(crate) fn assemble_prompt(text: &str, links: &[(String, String)], blocks: &[String]) -> String {
    let mut prompt = expand_urls(text, links);
    for block in blocks {
        seam(&mut prompt);
        prompt.push_str(block);
    }
    while prompt.ends_with('\n') {
        prompt.pop();
    }
    prompt
}

/// The seam rule of the assembly: the accumulated tail drops its
/// newline run, the joined part opens with its own separator.
fn seam(prompt: &mut String) {
    while prompt.ends_with('\n') {
        prompt.pop();
    }
}

/// The prompt parts of a stored message, rebuilt from the database
/// bytes: the resend context matches the original send even when the
/// original file is gone.
pub(crate) struct StoredPrompt {
    /// The user text with the inlined file blocks.
    pub prompt: String,
    /// The base64 images, `None` when the message had none.
    pub images: Option<Vec<String>>,
}

/// Rebuilds one stored message's prompt from the stored bytes: the
/// assembly runs through the single point.
pub(crate) fn prepare_stored(store: &Store, message: &ChatHistoryData) -> Result<StoredPrompt> {
    let (prompt, images) = render_message_parts(store, message)?;
    let images = if images.is_empty() {
        None
    } else {
        Some(images.into_iter().map(|(_, data)| data).collect())
    };
    Ok(StoredPrompt { prompt, images })
}

/// Renders a stored message as prompt parts: the text with the
/// inlined file texts, plus the image pairs — path and base64.
pub(crate) fn render_message_parts(
    store: &Store,
    message: &ChatHistoryData,
) -> Result<(String, Vec<(String, String)>)> {
    // the metadata is already in hand: a message without attachments
    // skips the blob query entirely
    if message.attachments.is_empty() {
        return Ok((message.text.clone(), Vec::new()));
    }
    let blobs = studio_states::get_chat_attachment_blobs(store, message.id.expect("stored message id"))?;
    // the links expand in place first: the copy mirrors the model prompt
    let links = url_blobs(&blobs)?;
    let mut blocks: Vec<String> = Vec::new();
    let mut images: Vec<(String, String)> = Vec::new();
    for blob in &blobs {
        let source = blob.source.as_deref().unwrap_or(&blob.name);
        match blob.kind {
            ChatAttachmentKind::Image => {
                blocks.push(render_image(source, &blob.mime, blob.data.len()));
                images.push((source.to_string(), BASE64.encode(&blob.data)));
            }
            // the image_url block expanded in place above: the bytes
            // ride the vision path only
            ChatAttachmentKind::ImageUrl => {
                images.push((source.to_string(), BASE64.encode(&blob.data)));
            }
            ChatAttachmentKind::Text => {
                blocks.push(render_inline(source, &blob.mime, blob.data.len(), stored_text(blob)?));
            }
            // the text_url block expanded in place above
            ChatAttachmentKind::TextUrl => {}
        }
    }
    Ok((assemble_prompt(&message.text, &links, &blocks), images))
}

/// Renders a stored message as text only — the compress base cannot
/// re-attach images, their blocks with the facts stay in the text.
pub(crate) fn render_message(store: &Store, message: &ChatHistoryData) -> Result<String> {
    Ok(render_message_parts(store, message)?.0)
}

/// The stored text bytes as UTF-8; the store keeps only validated
/// text, a broken blob is a data bug.
fn stored_text(blob: &ChatAttachmentBlob) -> Result<&str> {
    std::str::from_utf8(&blob.data).map_err(|_| anyhow!("Unsupported file type: {}.", blob.name))
}

/// The url-source attachments as (url, ready block) pairs for the
/// expansion: the text page renders its text block, the image — its
/// fact block; the image base64 rides the vision path separately.
fn url_blobs(blobs: &[ChatAttachmentBlob]) -> Result<Vec<(String, String)>> {
    blobs
        .iter()
        .filter(|blob| matches!(blob.kind, ChatAttachmentKind::TextUrl | ChatAttachmentKind::ImageUrl))
        .map(|blob| {
            let url = blob.source.clone().unwrap_or_else(|| blob.name.clone());
            let block = match blob.kind {
                ChatAttachmentKind::TextUrl => render_inline(&url, "text/plain", blob.data.len(), stored_text(blob)?),
                _ => render_image(&url, &blob.mime, blob.data.len()),
            };
            Ok((url, block))
        })
        .collect()
}
