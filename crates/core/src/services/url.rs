// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: Link expansion: the URLs of a send fetched into prompt parts.

//! Link expansion: the http(s) links of the composer text are
//! fetched into the same rows the file attachments use — the prompt
//! expands the links in place from these rows.

use std::sync::OnceLock;

use anyhow::Result;
use base64::Engine as _;
use base64::engine::general_purpose::STANDARD as BASE64;
use url::Url;

use studio_states::ChatAttachmentKind;
use studio_states::ChatAttachmentNewData;

/// The schemes the expansion serves.
const SCHEMES: [&str; 2] = ["https://", "http://"];

/// The fetch outcome of one link.
enum Page {
    /// The page text, ready for the prompt and the store.
    Content(String),
    /// An image: the sniffed mime and the raw bytes.
    Image(&'static str, Vec<u8>),
    /// The fetch failed: the bare URL stays in the prompt.
    Failed,
    /// Nothing the prompt can carry — an unsupported content type or
    /// a page without text: the link is skipped.
    Skipped,
}

/// The fetched links of one send: the rows ready to store with the
/// user message — the prompt expands both kinds in place from the
/// rows, the image bytes ride the vision path.
#[derive(Default)]
pub(crate) struct PreparedLinks {
    /// The rows ready to store.
    pub rows: Vec<ChatAttachmentNewData>,
    /// The base64 images of the image links — the vision gate input.
    pub images: Vec<String>,
    /// The stored bytes together — the total cap input.
    pub total: usize,
}

/// Fetches every link found in the text, sequentially — a send
/// carries a handful of links, parallelism buys nothing. A page over
/// its cap fails the whole send like an oversized file; a failed
/// fetch or an unsupported content type never does.
pub(crate) async fn expand(text: &str, size_max: usize) -> Result<PreparedLinks> {
    let mut prepared = PreparedLinks::default();
    for (url, host) in extract(text) {
        match fetch(&url, size_max).await? {
            Page::Content(content) => {
                prepared.total += content.len();
                prepared.rows.push(ChatAttachmentNewData {
                    name: host,
                    source: Some(url),
                    kind: ChatAttachmentKind::TextUrl,
                    mime: "text/plain".to_string(),
                    size: content.len() as i32,
                    data: content.into_bytes(),
                });
            }
            Page::Image(mime, bytes) => {
                prepared.total += bytes.len();
                prepared.images.push(BASE64.encode(&bytes));
                prepared.rows.push(ChatAttachmentNewData {
                    name: url_name(&url, &host),
                    source: Some(url),
                    kind: ChatAttachmentKind::ImageUrl,
                    mime: mime.to_string(),
                    size: bytes.len() as i32,
                    data: bytes,
                });
            }
            // the failed link expands to nothing: the bare URL stays
            // in the prompt, the reason lives in the log
            Page::Failed => {}
            Page::Skipped => {}
        }
    }
    Ok(prepared)
}

/// The shared HTTP client: the user agent keeps the default-agent
/// 403s away, the timeout keeps a dead link from stalling the send.
fn client() -> &'static reqwest::Client {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();
    CLIENT.get_or_init(|| {
        reqwest::Client::builder()
            .user_agent(format!("vibe-studio/{}", env!("CARGO_PKG_VERSION")))
            .timeout(std::time::Duration::from_secs(10))
            .build()
            .expect("reqwest client builds")
    })
}

/// Downloads one link within the cap and resolves the content: a
/// page is converted to text, a text document rides as is, anything
/// else is skipped.
async fn fetch(url: &str, size_max: usize) -> Result<Page> {
    let response = match client().get(url).send().await {
        Ok(response) => response,
        Err(error) => {
            log::warn!("link fetch failed [{url}]: {error}");
            return Ok(Page::Failed);
        }
    };
    if !response.status().is_success() {
        log::warn!("link fetch failed [{url}]: {}", response.status());
        return Ok(Page::Failed);
    }
    let mime = response
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|value| value.to_str().ok())
        .unwrap_or_default()
        .split(';')
        .next()
        .unwrap_or_default()
        .trim()
        .to_ascii_lowercase();
    // the cap holds during the download: an oversized page never
    // lands in memory whole
    let mut bytes: Vec<u8> = Vec::new();
    let mut response = response;
    loop {
        match response.chunk().await {
            Ok(Some(chunk)) => {
                if bytes.len() + chunk.len() > size_max {
                    anyhow::bail!("File is too large: {url}.");
                }
                bytes.extend_from_slice(&chunk);
            }
            Ok(None) => break,
            Err(error) => {
                log::warn!("link fetch failed [{url}]: {error}");
                return Ok(Page::Failed);
            }
        }
    }
    // the image sniff runs on the raw bytes first: the Content-Type
    // lies too often, the magic bytes decide
    if let Some(mime) = crate::services::attachment::sniff_mime(&bytes) {
        return Ok(Page::Image(mime, bytes));
    }
    let raw = String::from_utf8_lossy(&bytes);
    let content = if mime == "text/html" || mime == "application/xhtml+xml" {
        // the width keeps the paragraphs whole: the model context
        // needs no hard wrapping; the reference links are the
        // converter's noise — cleaned here, never on text/plain
        strip_link_refs(&html2text::from_read(raw.as_bytes(), 10_000))
    } else if mime.starts_with("text/") {
        raw.into_owned()
    } else {
        return Ok(Page::Skipped);
    };
    if content.trim().is_empty() {
        // a page without text gives the model nothing to read
        return Ok(Page::Skipped);
    }
    Ok(Page::Content(content))
}

/// The html2text output cleaned up: the reference markers read as
/// their text, the empty markers and the `[N]: target` definitions
/// drop — the targets are noise the model cannot follow. Runs on the
/// converted html only: in text/plain this may be the document's own
/// markdown.
fn strip_link_refs(content: &str) -> String {
    // the definitions drop first: the page's own text cannot take
    // the `[\d+]:` shape in the converted output
    let body = content
        .lines()
        .filter(|line| !is_ref_definition(line.trim()))
        .collect::<Vec<_>>()
        .join("\n");
    let mut out = String::with_capacity(body.len());
    let mut cursor = 0;
    while let Some(open) = body[cursor..].find('[') {
        let start = cursor + open;
        let Some(close) = body[start..].find(']') else {
            // no closing bracket: the tail is literal text, the
            // post-loop push emits it once
            break;
        };
        let close = start + close;
        let label = body[start + 1..close].trim();
        // the reference marker: `[label][N]` with the numeric target
        let is_ref = body[close + 1..].starts_with('[')
            && body[close + 2..].find(']').is_some_and(|end| {
                let target = &body[close + 2..close + 2 + end];
                !target.is_empty() && target.chars().all(|c| c.is_ascii_digit())
            });
        if is_ref {
            // the text before the marker always survives: an empty
            // marker must not eat its surroundings
            out.push_str(&body[cursor..start]);
            if !label.is_empty() {
                out.push_str(label);
            }
            cursor = close + 2 + body[close + 2..].find(']').expect("checked above") + 1;
        } else {
            out.push_str(&body[cursor..=start]);
            cursor = start + 1;
        }
    }
    out.push_str(&body[cursor..]);
    // the dropped markers leave blank runs behind: cap at one empty line
    let mut collapsed = String::with_capacity(out.len());
    let mut newlines = 0usize;
    for ch in out.chars() {
        if ch == '\n' {
            newlines += 1;
            if newlines <= 2 {
                collapsed.push('\n');
            }
        } else {
            newlines = 0;
            collapsed.push(ch);
        }
    }
    // the dropped definition block leaves the tail blank
    collapsed.trim_end().to_string()
}

/// The line is a reference definition of html2text: `[\d+]: target`.
fn is_ref_definition(line: &str) -> bool {
    line.starts_with('[')
        && line.find(']').is_some_and(|end| {
            let label = &line[1..end];
            !label.is_empty() && label.chars().all(|c| c.is_ascii_digit()) && line[end + 1..].starts_with(':')
        })
}

/// The http(s) links of the text in order of appearance, normalized
/// and deduplicated: one link fetches once however often it repeats.
fn extract(text: &str) -> Vec<(String, String)> {
    let mut found: Vec<(String, String)> = Vec::new();
    let mut from = 0;
    while let Some(idx) = text[from..].find("http") {
        let start = from + idx;
        from = start + "http".len();
        // the word boundary: `xhttp://` is not a link
        if text[..start].chars().next_back().is_some_and(|c| c.is_alphanumeric()) {
            continue;
        }
        let rest = &text[start..];
        let Some(scheme) = SCHEMES.into_iter().find(|scheme| rest.starts_with(scheme)) else {
            continue;
        };
        let candidate = format!("{scheme}{}", take_url(&rest[scheme.len()..]));
        let Ok(parsed) = Url::parse(&candidate) else {
            continue;
        };
        let Some(host) = parsed.host_str() else {
            continue;
        };
        let url = parsed.to_string();
        if !found.iter().any(|(seen, _)| *seen == url) {
            found.push((url, host.to_string()));
        }
    }
    found
}

/// The URL body up to the first whitespace or `<`, with the sentence
/// punctuation trimmed off the tail; a closing bracket trims only
/// unbalanced — a balanced one belongs to the link (a wiki path).
fn take_url(rest: &str) -> &str {
    let end = rest.find(|c: char| c.is_whitespace() || c == '<').unwrap_or(rest.len());
    let mut url = &rest[..end];
    loop {
        let Some(last) = url.chars().next_back() else {
            break;
        };
        let opener = match last {
            ')' => Some('('),
            ']' => Some('['),
            '}' => Some('{'),
            _ => None,
        };
        let trim = match opener {
            Some(open) => url.matches(open).count() < url.matches(last).count(),
            None => matches!(last, '.' | ',' | ';' | ':' | '!' | '?' | '"' | '\''),
        };
        if !trim {
            break;
        }
        url = &url[..url.len() - last.len_utf8()];
    }
    url
}

/// The attachment name of an image link: the last path segment,
/// the host as the fallback.
fn url_name(url: &str, host: &str) -> String {
    let path = Url::parse(url)
        .ok()
        .and_then(|parsed| parsed.path().rsplit('/').next().map(String::from))
        .filter(|name| !name.is_empty())
        .unwrap_or_else(|| host.to_string());
    path
}
