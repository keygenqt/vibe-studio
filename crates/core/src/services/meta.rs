// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The code block meta: fence scan, path resolve, meta inject, the apply click.

//! The code block meta service: the model marks code blocks with a
//! `path="..."` info token, the final answer gets a derived markdown
//! with `meta='...'` injected on the blocks the disk validates. A
//! click revalidates against the current disk and writes the file.
//! The raw text never carries meta — the derived text is the cache
//! of the final write only.

use std::collections::HashMap;
use std::ops::Range;
use std::path::PathBuf;

use anyhow::Result;
use anyhow::anyhow;
use spotpath::Lookup;

/// The operation of a clicked block: mirrors the feature type of its
/// meta; the wire enum mirrors this one.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BlockAction {
    /// Write the block content as a new file.
    Create,
    /// Replace the old block's region in the file with the block content.
    Replace,
}

/// One feature of a block meta: what the button of the block does.
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub(crate) enum BlockFeature {
    /// The slot is vacant — the block content becomes a new file.
    Create {
        /// The resolved absolute target path.
        path: String,
    },
    /// The file exists — the old block's region is replaced.
    Replace {
        /// The resolved absolute target path.
        path: String,
        /// The code id of the old block carrying the replaced content.
        #[serde(rename = "oldId")]
        old_id: i32,
    },
}

/// The meta of one block, injected into the fence info string; an
/// old block carries the id alone — no features, no button.
#[derive(Debug, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
struct BlockMeta {
    code_id: i32,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    features: Vec<BlockFeature>,
}

/// One closed fence of the scan.
struct Block {
    /// The scan number among the closed fences with a non-empty
    /// path; `None` = no path, the block never carries meta.
    code_id: Option<usize>,
    /// The trimmed info string.
    info: String,
    /// The span of the trimmed info string in the source.
    info_span: Range<usize>,
    /// The raw content between the fences.
    content: String,
}

/// An open fence waiting for its closer.
struct OpenFence {
    marker: char,
    run: usize,
    info: String,
    info_span: Range<usize>,
    content_start: usize,
}

/// The resolved target of a block path.
enum Target {
    /// The file exists — the replace branch reads it.
    File(PathBuf),
    /// The slot is free in a live directory — the create branch writes it.
    Slot(PathBuf),
}

/// The derived markdown of a final answer: the raw text with the
/// meta injected on the blocks the disk validates. `None` = silence:
/// nothing to inject, nothing to strip — the raw text renders.
pub(crate) fn create_meta(text: &str) -> Option<String> {
    let blocks = scan_blocks(text);
    if blocks.is_empty() {
        return None;
    }
    let features = plan(&blocks);
    let stripped = blocks.iter().any(|block| info_meta(&block.info).is_some());
    if features.is_empty() && !stripped {
        return None;
    }
    Some(inject(text, &blocks, &features))
}

/// Applies a clicked block: the meta frozen in the derived text is
/// the authority, the disk is revalidated at the click — a stale
/// render never writes. Returns the written path.
pub(crate) fn emit_meta_action(meta_text: &str, code_id: i32, action: BlockAction) -> Result<String> {
    let blocks = scan_blocks(meta_text);
    // the metas of the derived text: the frozen plan; the scan only
    // carries the contents
    let metas: Vec<(usize, BlockMeta)> = blocks
        .iter()
        .enumerate()
        .filter_map(|(index, block)| {
            info_meta(&block.info)
                .and_then(|json| serde_json::from_str(&json).ok())
                .map(|meta| (index, meta))
        })
        .collect();
    let (clicked_index, clicked_meta) = metas
        .iter()
        .find(|(_, meta)| meta.code_id == code_id)
        .ok_or_else(|| anyhow!("Unknown code block."))?;
    // v1 carries exactly one feature — the button's contract
    let [feature] = clicked_meta.features.as_slice() else {
        anyhow::bail!("The block has no apply action.");
    };
    match (action, feature) {
        (BlockAction::Create, BlockFeature::Create { path }) => write_create(path, needle_of(&blocks[*clicked_index])),
        (BlockAction::Replace, BlockFeature::Replace { path, old_id }) => {
            // the old block by its frozen id: its content is the needle
            let old_index = metas
                .iter()
                .find(|(_, meta)| meta.code_id == *old_id)
                .map(|(index, _)| *index)
                .ok_or_else(|| anyhow!("The file has changed since the answer."))?;
            write_replace(path, needle_of(&blocks[old_index]), needle_of(&blocks[*clicked_index]))
        }
        _ => anyhow::bail!("The action does not match the block."),
    }
}

/// One pass over the fences: the line machine keeps the paired
/// marker, the run length and the info span; only closed fences
/// become blocks, an unclosed tail stays out.
fn scan_blocks(text: &str) -> Vec<Block> {
    let mut blocks: Vec<Block> = Vec::new();
    let mut code_seq = 0usize;
    let mut open: Option<OpenFence> = None;
    let mut offset = 0usize;
    for raw in text.split_inclusive('\n') {
        let no_lf = raw.strip_suffix('\n').unwrap_or(raw);
        let line = no_lf.strip_suffix('\r').unwrap_or(no_lf);
        let line_start = offset;
        offset += raw.len();
        let closing = matches!(&open, Some(state) if fence_close(line, state.marker, state.run));
        if closing {
            let state = open.take().expect("closing implies an open fence");
            // only closed fences with a non-empty path take a number
            let code_id = match info_path(&state.info) {
                Some(path) if !path.is_empty() => {
                    let id = code_seq;
                    code_seq += 1;
                    Some(id)
                }
                _ => None,
            };
            blocks.push(Block {
                code_id,
                info: state.info,
                info_span: state.info_span,
                content: text[state.content_start..line_start].to_string(),
            });
        } else if open.is_none() {
            if let Some((marker, run, info_rel)) = fence_open(line) {
                open = Some(OpenFence {
                    marker,
                    run,
                    info: line[info_rel.clone()].to_string(),
                    info_span: line_start + info_rel.start..line_start + info_rel.end,
                    content_start: offset,
                });
            }
        }
    }
    blocks
}

/// The opening fence of a line: 0–3 spaces, a run of 3+ backticks or
/// tildes, the trimmed info span; a backtick fence carries no
/// backtick in its info string.
fn fence_open(line: &str) -> Option<(char, usize, Range<usize>)> {
    let indent = line.len() - line.trim_start_matches(' ').len();
    if indent > 3 {
        return None;
    }
    let rest = &line[indent..];
    let marker = rest.chars().next()?;
    if marker != '`' && marker != '~' {
        return None;
    }
    let run = rest.chars().take_while(|&c| c == marker).count();
    if run < 3 {
        return None;
    }
    let info_raw = &rest[run..];
    if marker == '`' && info_raw.contains('`') {
        return None;
    }
    let lead = info_raw.len() - info_raw.trim_start().len();
    let start = indent + run + lead;
    Some((marker, run, start..start + info_raw.trim().len()))
}

/// The closing fence: the same marker, a run of at least the opening
/// length, nothing but whitespace after.
fn fence_close(line: &str, marker: char, run: usize) -> bool {
    let indent = line.len() - line.trim_start_matches(' ').len();
    if indent > 3 {
        return false;
    }
    let rest = &line[indent..];
    let Some(closing_marker) = rest.chars().next() else {
        return false;
    };
    if closing_marker != marker {
        return false;
    }
    let closing_run = rest.chars().take_while(|&c| c == marker).count();
    if closing_run < run {
        return false;
    }
    rest[closing_run..].trim().is_empty()
}

/// The quote-aware tokens of an info string: a quote swallows the
/// spaces until its pair; no escapes, an unclosed quote runs to the end.
fn tokens(info: &str) -> Vec<&str> {
    let mut out = Vec::new();
    let mut rest = info;
    loop {
        rest = rest.trim_start();
        if rest.is_empty() {
            return out;
        }
        let mut quote: Option<char> = None;
        let mut split = rest.len();
        for (index, ch) in rest.char_indices() {
            if quote.is_some() {
                if Some(ch) == quote {
                    quote = None;
                }
            } else if ch == '"' || ch == '\'' {
                quote = Some(ch);
            } else if ch.is_whitespace() {
                split = index;
                break;
            }
        }
        out.push(&rest[..split]);
        rest = &rest[split..];
    }
}

/// The lenient `path` token: `path="..."`, `path='...'` or bare.
fn info_path(info: &str) -> Option<String> {
    let token = tokens(info).into_iter().find(|token| token.starts_with("path="))?;
    Some(unquote(token.strip_prefix("path=")?))
}

/// The meta token: the JSON payload inside — `meta='{...}'` is one
/// token, spaces inside the quotes included.
fn info_meta(info: &str) -> Option<String> {
    let token = tokens(info).into_iter().find(|token| token.starts_with("meta="))?;
    let json = unquote(token.strip_prefix("meta=")?);
    (!json.is_empty()).then_some(json)
}

/// Strips one matching pair of quotes; a bare value passes as is.
fn unquote(value: &str) -> String {
    let quoted = value.len() >= 2
        && (value.starts_with('"') && value.ends_with('"') || value.starts_with('\'') && value.ends_with('\''));
    if quoted {
        value[1..value.len() - 1].to_string()
    } else {
        value.to_string()
    }
}

/// The disk verdict of a path: exactly one existing file — the file
/// branch; a vacant slot whose missing tail is at most three
/// directories — the create branch; everything else (ambiguity, a
/// file in the way, a deeper hole, a directory) is silence.
fn resolve(path: &str) -> Option<Target> {
    match spotpath::Finder::new().level(3).lookup(path) {
        Ok(Lookup::Found(mut hits)) if hits.len() == 1 && hits[0].is_file() => Some(Target::File(hits.remove(0))),
        Ok(Lookup::Vacant(slot)) => Some(Target::Slot(slot)),
        _ => None,
    }
}

/// The group key: the resolved target as a string.
fn target_path(target: &Target) -> String {
    match target {
        Target::File(path) => path.to_string_lossy().into_owned(),
        Target::Slot(path) => path.to_string_lossy().into_owned(),
    }
}

/// The resolved absolute path — file or vacant slot — for callers
/// outside the module; the IDE open reuses the apply's resolve.
pub(crate) fn resolve_path(path: &str) -> Option<String> {
    resolve(path).map(|target| target_path(&target))
}

/// The old-block marker: the id alone, no features — no button.
fn meta_marker(code_id: i32) -> BlockMeta {
    BlockMeta {
        code_id,
        features: Vec::new(),
    }
}

/// The new-block meta with its single feature — the button.
fn meta_feature(code_id: i32, feature: BlockFeature) -> BlockMeta {
    BlockMeta {
        code_id,
        features: vec![feature],
    }
}

/// The block content as the needle — the bytes between the fences.
fn needle_of(block: &Block) -> &str {
    block.content.as_str()
}

/// The render plan: the metas per block index. The blocks group by
/// their resolved target; a file group splits by content — the found
/// needles are old, the rest new — and pairs positionally. Every
/// branch the matrix rejects stays silent.
fn plan(blocks: &[Block]) -> Vec<(usize, BlockMeta)> {
    let mut order: Vec<String> = Vec::new();
    let mut groups: HashMap<String, (Target, Vec<usize>)> = HashMap::new();
    for (index, block) in blocks.iter().enumerate() {
        if block.code_id.is_none() || needle_of(block).trim().is_empty() {
            continue;
        }
        let Some(path) = info_path(&block.info).filter(|path| !path.is_empty()) else {
            continue;
        };
        let Some(target) = resolve(&path) else { continue };
        let key = target_path(&target);
        let entry = groups.entry(key.clone()).or_insert_with(|| {
            order.push(key.clone());
            (target, Vec::new())
        });
        entry.1.push(index);
    }
    let mut metas: Vec<(usize, BlockMeta)> = Vec::new();
    for key in &order {
        let (target, members) = &groups[key];
        match target {
            // the slot: a lone block writes a new file, a crowd is a broken answer
            Target::Slot(path) => {
                let [index] = members.as_slice() else { continue };
                let code_id = blocks[*index].code_id.expect("grouped blocks carry ids");
                metas.push((
                    *index,
                    meta_feature(
                        code_id as i32,
                        BlockFeature::Create {
                            path: path.to_string_lossy().into_owned(),
                        },
                    ),
                ));
            }
            // the file: the content split — found needles are old, the rest new
            Target::File(path) => {
                let Ok(file) = std::fs::read_to_string(path) else {
                    continue;
                };
                let olds: Vec<usize> = members
                    .iter()
                    .copied()
                    .filter(|&index| find_needle(&file, needle_of(&blocks[index])).is_some())
                    .collect();
                let news: Vec<usize> = members
                    .iter()
                    .copied()
                    .filter(|&index| find_needle(&file, needle_of(&blocks[index])).is_none())
                    .collect();
                // zip pairs in doc order and cuts at the shorter
                // list: an extra block stays silent alone
                for (old_index, new_index) in olds.into_iter().zip(news) {
                    let old_id = blocks[old_index].code_id.expect("grouped blocks carry ids") as i32;
                    let new_id = blocks[new_index].code_id.expect("grouped blocks carry ids") as i32;
                    metas.push((old_index, meta_marker(old_id)));
                    metas.push((
                        new_index,
                        meta_feature(
                            new_id,
                            BlockFeature::Replace {
                                path: key.clone(),
                                old_id,
                            },
                        ),
                    ));
                }
            }
        }
    }
    metas.sort_by_key(|(index, _)| *index);
    metas
}

/// The first occurrence of the needle in the haystack: the exact
/// bytes first — with the trailing newline, then without — the
/// trim-normalized line window last. The range never carries a
/// trailing newline: the splice keeps the file's own.
fn find_needle(haystack: &str, needle: &str) -> Option<Range<usize>> {
    let trimmed = needle.strip_suffix('\n').unwrap_or(needle);
    let trimmed = trimmed.strip_suffix('\r').unwrap_or(trimmed);
    if trimmed.is_empty() {
        return None;
    }
    if let Some(start) = haystack.find(needle) {
        return Some(start..start + trimmed.len());
    }
    if let Some(start) = haystack.find(trimmed) {
        return Some(start..start + trimmed.len());
    }
    // the fallback: trim every line, the first all-equal window wins
    let lines: Vec<(&str, usize)> = haystack
        .split_inclusive('\n')
        .scan(0usize, |offset, raw| {
            let start = *offset;
            *offset += raw.len();
            let line = raw.strip_suffix('\n').unwrap_or(raw);
            Some((line.strip_suffix('\r').unwrap_or(line), start))
        })
        .collect();
    let expected: Vec<&str> = trimmed.lines().map(str::trim).collect();
    for window in lines.windows(expected.len()) {
        if window.iter().zip(&expected).all(|((line, _), one)| line.trim() == *one) {
            let last = &window[expected.len() - 1];
            return Some(window[0].1..last.0.len() + last.1);
        }
    }
    None
}

/// The derived info string: the original tokens minus any meta, the
/// planned meta appended last.
fn render_info(info: &str, meta: Option<&BlockMeta>) -> String {
    let mut out = tokens(info)
        .into_iter()
        .filter(|token| !token.starts_with("meta="))
        .collect::<Vec<_>>()
        .join(" ");
    if let Some(json) = meta.and_then(|meta| serde_json::to_string(meta).ok()) {
        if !out.is_empty() {
            out.push(' ');
        }
        out.push_str(&format!("meta='{json}'"));
    }
    out
}

/// The derived markdown: the original text with the info strings
/// rebuilt — the model-written meta never survives, only the planned
/// metas go back; every other byte passes untouched.
fn inject(text: &str, blocks: &[Block], metas: &[(usize, BlockMeta)]) -> String {
    let by_index: HashMap<usize, &BlockMeta> = metas.iter().map(|(index, meta)| (*index, meta)).collect();
    let mut out = String::with_capacity(text.len());
    let mut cursor = 0usize;
    for (index, block) in blocks.iter().enumerate() {
        out.push_str(&text[cursor..block.info_span.start]);
        cursor = block.info_span.end;
        out.push_str(&render_info(&block.info, by_index.get(&index).copied()));
    }
    out.push_str(&text[cursor..]);
    out
}

/// The create click: the slot was vacant at the render — a file that
/// appeared since refuses the write. The dir-all is the belt over
/// the vacant contract.
fn write_create(path: &str, content: &str) -> Result<String> {
    let path = PathBuf::from(path);
    if path.exists() {
        anyhow::bail!("The file already exists.");
    }
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    std::fs::write(&path, content)?;
    Ok(path.to_string_lossy().into_owned())
}

/// The replace click: the needle must sit in the current file — a
/// changed file refuses. The first occurrence is spliced; the write
/// is whole-file.
fn write_replace(path: &str, needle: &str, content: &str) -> Result<String> {
    let path = PathBuf::from(path);
    let file = std::fs::read_to_string(&path).map_err(|_| anyhow!("The file has changed since the answer."))?;
    let range = find_needle(&file, needle).ok_or_else(|| anyhow!("The file has changed since the answer."))?;
    // one trailing newline goes to the file's own seam
    let content = content.strip_suffix('\n').unwrap_or(content);
    let content = content.strip_suffix('\r').unwrap_or(content);
    let mut updated = String::with_capacity(file.len() + content.len());
    updated.push_str(&file[..range.start]);
    updated.push_str(content);
    updated.push_str(&file[range.end..]);
    std::fs::write(&path, updated)?;
    Ok(path.to_string_lossy().into_owned())
}
