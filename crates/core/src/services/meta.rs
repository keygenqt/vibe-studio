// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The code block meta: fence scan, path resolve, meta inject, the apply click.

//! The code block meta service. The model marks code blocks with a
//! `path="..."` info token; the final answer gets a derived markdown
//! with `meta='...'` injected on the blocks the disk validates.
//!
//! The plan: `get_blocks` scans the closed fences, the path blocks
//! group by the resolved target — an existing file or a vacant slot
//! (`spotpath`). In a file group the old carries the id marker
//! alone, no button — its content sits in the file exactly once,
//! on whole lines; a new is not an old and reworks exactly one old,
//! proven by steps in the strength order — the model's marker, the
//! structure, the content proofs, the group's remainder; the first
//! proof wins, an ambiguity silences. It carries the single
//! feature, the button.
//!
//! Whatever the strictness rejects — a second candidate, a doubled
//! old, a doubled new, a crowd on a slot — stays silent: no meta,
//! no button.
//!
//! A click revalidates the frozen plan against the current disk:
//! the old region must still sit in the file exactly once, then it
//! is spliced out and the new content takes its place. The raw
//! text never carries meta — the derived text is the cache of the
//! final write only.

use std::collections::{HashMap, HashSet};
use std::io::Write;
use std::ops::Range;
use std::path::PathBuf;

use anyhow::Result;
use anyhow::anyhow;
use spotpath::Lookup;

/// The vocabulary step: the size of the identifier set an old must
/// keep in the new — the domain names survive a rework.
const PAIRED_OLD_WORDS: usize = 5;

/// The anchor step: the debris lines one edge may step over before
/// the first weighted shared line — a rework often rewrites the
/// edge line of the block.
const ANCHOR_EDGE_SKIP: usize = 1;

// ---- out: the public surface --------------------------------------------------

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

/// The derived markdown of a final answer: the orchestrator scans
/// the blocks, groups them by the resolved disk target and calls the
/// verdicts — old first, then new over the rest; the metas land in
/// the info strings. `None` = silence: nothing to inject, nothing to
/// strip — the raw text renders.
pub(crate) fn create_meta(text: &str) -> Option<String> {
    let blocks = get_blocks(text);
    if blocks.is_empty() {
        return None;
    }
    // the groups by resolved target keep the order of their birth
    let mut order: Vec<String> = Vec::new();
    let mut groups: HashMap<String, (Target, Vec<usize>)> = HashMap::new();
    for (index, block) in blocks.iter().enumerate() {
        if block.code_id.is_none() || block.content.trim().is_empty() {
            continue;
        }
        let Some(path) = info_path(&block.info).filter(|path| !path.is_empty()) else {
            continue;
        };
        let Some(target) = resolve_target(&path) else { continue };
        let key = resolve_target_path(&target);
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
                    add_meta_new(
                        code_id as i32,
                        BlockFeature::Create {
                            path: path.to_string_lossy().into_owned(),
                        },
                    ),
                ));
            }
            // the file: the old verdict over the whole group first,
            // then the new over the rest — a new pairs with the old
            // it holds, never by position
            Target::File(path) => {
                let Ok(file) = std::fs::read_to_string(path) else {
                    continue;
                };
                let olds: Vec<usize> = members
                    .iter()
                    .copied()
                    .filter(|&index| find_old_span(&blocks[index].content, &file).is_some())
                    .collect();
                let old_blocks: Vec<(usize, &str)> = olds
                    .iter()
                    .map(|&index| (index, blocks[index].content.as_str()))
                    .collect();
                // every old carries its marker, paired or not
                for index in &olds {
                    let code_id = blocks[*index].code_id.expect("grouped blocks carry ids") as i32;
                    metas.push((
                        *index,
                        BlockMeta {
                            code_id,
                            features: Vec::new(),
                        },
                    ));
                }
                // one old serves one rework: an identical second claimant
                // is a stream glitch, a different one is an alternative
                let news: Vec<(usize, &str)> = members
                    .iter()
                    .copied()
                    .filter(|&index| !olds.contains(&index))
                    .map(|index| (index, blocks[index].content.as_str()))
                    .collect();
                // the labeled members of the group: the marker lines pair
                let labels: HashMap<usize, BlockLabel> = members
                    .iter()
                    .filter_map(|&index| blocks[index].label.map(|label| (index, label)))
                    .collect();
                let mut claimed: Vec<(usize, &str)> = Vec::new();
                for &(index, content) in &news {
                    let Some(old_index) = find_paired_old(content, index, &news, &old_blocks, &labels) else {
                        continue;
                    };
                    if claimed
                        .iter()
                        .any(|&(claimed_old, claimed_content)| claimed_old == old_index && claimed_content == content)
                    {
                        continue;
                    }
                    claimed.push((old_index, content));
                    let code_id = blocks[index].code_id.expect("grouped blocks carry ids");
                    let old_id = blocks[old_index].code_id.expect("grouped blocks carry ids") as i32;
                    metas.push((
                        index,
                        add_meta_new(
                            code_id as i32,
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
    // the model-written meta never survives: its presence alone may
    // force the rebuild even without a planned feature
    let stripped = blocks.iter().any(|block| info_meta(&block.info).is_some());
    if metas.is_empty() && !stripped {
        return None;
    }
    Some(inject_meta(text, &blocks, &metas))
}

/// Applies a clicked block: the meta frozen in the derived text is
/// the authority, the disk is revalidated at the click — a stale
/// render never writes. The action exists on a new only: an old
/// marker carries no feature. Returns the written path.
pub(crate) fn emit_meta_action(meta_text: &str, code_id: i32, action: BlockAction) -> Result<String> {
    let blocks = get_blocks(meta_text);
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
        (BlockAction::Create, BlockFeature::Create { path }) => apply_create(path, &blocks[*clicked_index].content),
        (BlockAction::Replace, BlockFeature::Replace { path, old_id }) => {
            // the old block by its frozen id: its content is the needle
            let old_index = metas
                .iter()
                .find(|(_, meta)| meta.code_id == *old_id)
                .map(|(index, _)| *index)
                .ok_or_else(|| anyhow!("The file has changed since the answer."))?;
            apply_replace(path, &blocks[old_index].content, &blocks[*clicked_index].content)
        }
        _ => anyhow::bail!("The action does not match the block."),
    }
}

/// The resolved absolute path — file or vacant slot — for callers
/// outside the module; the IDE open reuses the apply's resolve.
pub(crate) fn resolve_path(path: &str) -> Option<String> {
    resolve_target(path).map(|target| resolve_target_path(&target))
}

// ---- scan: text to fence blocks -----------------------------------------------

/// The marker label of a block: the answer format may label an old
/// and its rework with a lone word line above the fence.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum BlockLabel {
    Old,
    New,
}

/// One closed fence of the scan.
struct Block {
    /// The scan number among the closed fences with a non-empty
    /// path; `None` = no path, the block never carries meta.
    code_id: Option<usize>,
    /// The marker word above the fence, if any.
    label: Option<BlockLabel>,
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
    label: Option<BlockLabel>,
    info: String,
    info_span: Range<usize>,
    content_start: usize,
}

/// One pass over the fences: the line machine keeps the paired
/// marker, the run length, the label above and the info span; only
/// closed fences become blocks, an unclosed tail stays out.
fn get_blocks(text: &str) -> Vec<Block> {
    let mut blocks: Vec<Block> = Vec::new();
    let mut code_seq = 0usize;
    let mut open: Option<OpenFence> = None;
    let mut offset = 0usize;
    for raw in text.split_inclusive('\n') {
        let no_lf = raw.strip_suffix('\n').unwrap_or(raw);
        let line = no_lf.strip_suffix('\r').unwrap_or(no_lf);
        let line_start = offset;
        offset += raw.len();
        // the closing fence: the same marker, a run of at least the
        // opening length, nothing but whitespace after
        let closing = match &open {
            Some(state) => {
                let indent = line.len() - line.trim_start_matches(' ').len();
                let rest = &line[indent..];
                if indent > 3 || rest.chars().next() != Some(state.marker) {
                    false
                } else {
                    let close_run = rest.chars().take_while(|&c| c == state.marker).count();
                    close_run >= state.run && rest[close_run..].trim().is_empty()
                }
            }
            None => false,
        };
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
                label: state.label,
                info: state.info,
                info_span: state.info_span,
                content: text[state.content_start..line_start].to_string(),
            });
        } else if open.is_none() {
            // the opening fence: 0–3 spaces, a run of 3+ backticks or
            // tildes; a backtick fence carries no backtick in its info
            let indent = line.len() - line.trim_start_matches(' ').len();
            let rest = &line[indent..];
            let Some(marker) = rest.chars().next().filter(|&c| c == '`' || c == '~') else {
                continue;
            };
            let run = rest.chars().take_while(|&c| c == marker).count();
            if run < 3 {
                continue;
            }
            let info_raw = &rest[run..];
            if marker == '`' && info_raw.contains('`') {
                continue;
            }
            let lead = info_raw.len() - info_raw.trim_start().len();
            let start = indent + run + lead;
            let end = start + info_raw.trim().len();
            open = Some(OpenFence {
                marker,
                run,
                label: fence_label(&text[..line_start]),
                info: line[start..end].to_string(),
                info_span: line_start + start..line_start + end,
                content_start: offset,
            });
        }
    }
    blocks
}

/// The label of a fence: the nearest non-empty line of the two above
/// it, stripped to letters and digits and lowered — `New`, `**New**`,
/// `#NEW` and `New:` read the same; a prose line never matches. The
/// marker word answers in the three studio locales — en, ru, cn.
fn fence_label(above: &str) -> Option<BlockLabel> {
    above
        .lines()
        .rev()
        .take(2)
        .find_map(|line| {
            let cleaned = line.chars().filter(|c| c.is_alphanumeric()).collect::<String>();
            (!cleaned.is_empty()).then(|| cleaned.to_lowercase())
        })
        .and_then(|cleaned| match cleaned.as_str() {
            "old" | "старый" | "старая" | "старое" | "старые" | "旧" => Some(BlockLabel::Old),
            "new" | "новый" | "новая" | "новое" | "новые" | "新" => Some(BlockLabel::New),
            _ => None,
        })
}

// ---- info: the info string parsing --------------------------------------------

/// The quote-aware parts of an info string: a quote swallows the
/// spaces until its pair; no escapes, an unclosed quote runs to the end.
fn info_parts(info: &str) -> Vec<&str> {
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
    let token = info_parts(info).into_iter().find(|token| token.starts_with("path="))?;
    Some(info_unquote(token.strip_prefix("path=")?))
}

/// The meta token: the JSON payload inside — `meta='{...}'` is one
/// token, spaces inside the quotes included.
fn info_meta(info: &str) -> Option<String> {
    let token = info_parts(info).into_iter().find(|token| token.starts_with("meta="))?;
    let json = info_unquote(token.strip_prefix("meta=")?);
    (!json.is_empty()).then_some(json)
}

/// Strips one matching pair of quotes; a bare value passes as is.
fn info_unquote(value: &str) -> String {
    let quoted = value.len() >= 2
        && (value.starts_with('"') && value.ends_with('"') || value.starts_with('\'') && value.ends_with('\''));
    if quoted {
        value[1..value.len() - 1].to_string()
    } else {
        value.to_string()
    }
}

// ---- resolve: the disk verdict of a path --------------------------------------

/// The resolved target of a block path.
enum Target {
    /// The file exists — the replace branch reads it.
    File(PathBuf),
    /// The slot is free in a live directory — the create branch writes it.
    Slot(PathBuf),
}

/// The disk verdict of a path: exactly one existing file — the file
/// branch; a vacant slot whose missing tail is at most three
/// directories — the create branch; everything else (ambiguity, a
/// file in the way, a deeper hole, a directory) is silence.
fn resolve_target(path: &str) -> Option<Target> {
    match spotpath::Finder::new().level(3).lookup(path) {
        Ok(Lookup::Found(mut hits)) if hits.len() == 1 && hits[0].is_file() => Some(Target::File(hits.remove(0))),
        Ok(Lookup::Vacant(slot)) => Some(Target::Slot(slot)),
        _ => None,
    }
}

/// The group key: the resolved target as a string.
fn resolve_target_path(target: &Target) -> String {
    match target {
        Target::File(path) => path.to_string_lossy().into_owned(),
        Target::Slot(path) => path.to_string_lossy().into_owned(),
    }
}

// ---- find: the old and new pair verdicts --------------------------------------

/// The single whole-line occurrence of the needle in the haystack:
/// the needle sits on whole lines — a line start before it, a line
/// end after it; only the file's missing final newline at the EOF is
/// tolerated. Nothing inside is normalized. `None` = no match, or
/// more than one — a region not splicable for sure. One mechanism
/// for three roles: the old verdict, the containment check, the
/// click's revalidation.
fn find_old_span(needle: &str, haystack: &str) -> Option<Range<usize>> {
    let trimmed = needle.strip_suffix('\n').unwrap_or(needle);
    let trimmed = trimmed.strip_suffix('\r').unwrap_or(trimmed);
    if trimmed.is_empty() {
        return None;
    }
    let bytes = haystack.as_bytes();
    let mut found: Option<Range<usize>> = None;
    let mut base = 0usize;
    while let Some(shift) = haystack[base..].find(trimmed) {
        let start = base + shift;
        let end = start + trimmed.len();
        let whole_line = (start == 0 || bytes[start - 1] == b'\n') && (end == bytes.len() || bytes[end] == b'\n');
        if whole_line {
            // a second splicable region is ambiguity — silence beats risk
            if found.is_some() {
                return None;
            }
            found = Some(start..end);
        }
        // one byte past the match start; a multi-byte char is stepped over
        base += shift + 1;
        while base < haystack.len() && !haystack.is_char_boundary(base) {
            base += 1;
        }
    }
    found
}

/// The verdict of one search step: the paired old's block index, no
/// claim — the next step decides, or the ambiguity — silence.
enum PairStep {
    /// The proven old: its block index.
    Paired(usize),
    /// No candidate here: the search walks to the next step.
    Next,
    /// More than one candidate: silence beats risk.
    Reject,
}

/// The new verdict over a block that took no old verdict: which old
/// it reworks. The base steps decide first, the leftover step closes
/// a new the base left without a proof.
fn find_paired_old(
    new: &str,
    new_index: usize,
    news: &[(usize, &str)],
    olds: &[(usize, &str)],
    labels: &HashMap<usize, BlockLabel>,
) -> Option<usize> {
    match find_paired_old_base(new, new_index, news, olds, labels) {
        PairStep::Paired(old_index) => return Some(old_index),
        PairStep::Reject => return None,
        PairStep::Next => {}
    }
    match find_paired_old_leftover(new_index, news, olds, labels) {
        PairStep::Paired(old_index) => Some(old_index),
        _ => None,
    }
}

/// The base steps of the verdict: the model's marker decides first,
/// then the structure, then the content proofs in the strength
/// order; any ambiguity silences the block. The labeled step: the
/// marker lines pair the labeled neighbors. The alone step: the
/// group holds exactly this new and one old. The containment step:
/// the old sits whole inside the new. The anchor step: the shared
/// line runs around the reworked middle, strong on its own, weak
/// only beside its old. The islands step: the shared lines keep
/// their order anywhere in the pair. The vocabulary step: the
/// rarest identifier words of the old all sit in the new. `Next` =
/// no proof here — the leftover step decides, or silence.
fn find_paired_old_base(
    new: &str,
    new_index: usize,
    news: &[(usize, &str)],
    olds: &[(usize, &str)],
    labels: &HashMap<usize, BlockLabel>,
) -> PairStep {
    match find_paired_old_labeled(new_index, labels, olds) {
        PairStep::Paired(old_index) => return PairStep::Paired(old_index),
        PairStep::Reject => return PairStep::Reject,
        PairStep::Next => {}
    }
    match find_paired_old_alone(news.len(), olds) {
        PairStep::Paired(old_index) => return PairStep::Paired(old_index),
        PairStep::Reject => return PairStep::Reject,
        PairStep::Next => {}
    }
    match find_paired_old_contained(new, olds) {
        PairStep::Paired(old_index) => return PairStep::Paired(old_index),
        PairStep::Reject => return PairStep::Reject,
        PairStep::Next => {}
    }
    match find_paired_old_anchored(new, new_index, olds) {
        PairStep::Paired(old_index) => return PairStep::Paired(old_index),
        PairStep::Reject => return PairStep::Reject,
        PairStep::Next => {}
    }
    match find_paired_old_islands(new, olds) {
        PairStep::Paired(old_index) => return PairStep::Paired(old_index),
        PairStep::Reject => return PairStep::Reject,
        PairStep::Next => {}
    }
    match find_paired_old_words(new, olds) {
        PairStep::Paired(old_index) => return PairStep::Paired(old_index),
        PairStep::Reject => return PairStep::Reject,
        PairStep::Next => {}
    }
    PairStep::Next
}

/// The leftover step, the last in the order and the only one
/// without a content proof — the same structural bet as the alone
/// step, applied to the group's remainder: every other new is
/// decided by the base steps and exactly one old stays unclaimed.
/// A second new without a proof is ambiguity — silence.
fn find_paired_old_leftover(
    new_index: usize,
    news: &[(usize, &str)],
    olds: &[(usize, &str)],
    labels: &HashMap<usize, BlockLabel>,
) -> PairStep {
    // the base verdicts of the other news, recomputed — the verdict
    // never depends on the scan order of the group
    let mut claimed: HashSet<usize> = HashSet::new();
    for &(other_index, other) in news {
        if other_index == new_index {
            continue;
        }
        match find_paired_old_base(other, other_index, news, olds, labels) {
            // a second new without a proof: the remainder is no pair
            PairStep::Next => return PairStep::Reject,
            PairStep::Paired(old_index) => {
                claimed.insert(old_index);
            }
            PairStep::Reject => {}
        }
    }
    let mut rest = olds
        .iter()
        .map(|(old_index, _)| *old_index)
        .filter(|old_index| !claimed.contains(old_index));
    match (rest.next(), rest.next()) {
        (Some(old_index), None) => PairStep::Paired(old_index),
        _ => PairStep::Next,
    }
}

/// The labeled step, the first in the order: the answer format may
/// mark an old and its rework with a lone Old or New word line above
/// the fences. The labeled members of the group walk in the scan
/// order; two consecutive labeled members with different labels
/// pair — both directions, Old above New or New above Old — and the
/// old side must hold the disk verdict. A labeled old without it
/// pairs nothing yet keeps its slot: dropping it would fake the
/// adjacency of the next pair. The label is the model's own claim —
/// no content proof runs.
fn find_paired_old_labeled(new_index: usize, labels: &HashMap<usize, BlockLabel>, olds: &[(usize, &str)]) -> PairStep {
    // the labeled members in the scan order
    let mut walk: Vec<(usize, BlockLabel)> = labels.iter().map(|(&index, &label)| (index, label)).collect();
    walk.sort_by_key(|(index, _)| *index);
    let mut cursor = 0usize;
    while cursor + 1 < walk.len() {
        let (a_index, a_label) = walk[cursor];
        let (b_index, b_label) = walk[cursor + 1];
        // the old side by label must hold the disk verdict
        let old_index = match (a_label, b_label) {
            (BlockLabel::Old, BlockLabel::New) => Some(a_index),
            (BlockLabel::New, BlockLabel::Old) => Some(b_index),
            _ => None,
        }
        .filter(|&index| olds.iter().any(|&(old_index, _)| old_index == index));
        match old_index {
            Some(old_index) => {
                if a_index == new_index || b_index == new_index {
                    return PairStep::Paired(old_index);
                }
                // the pair is consumed: both leave the walk
                cursor += 2;
            }
            // no pair here — the same labels or a breaker: the walk
            // steps one member further
            None => cursor += 1,
        }
    }
    PairStep::Next
}

/// The alone step, the structural proof, next after the marker:
/// the group holds exactly this new and one old — the structure
/// decides before any content scan; the answer format shows the old
/// and its rework side by side.
fn find_paired_old_alone(news_len: usize, olds: &[(usize, &str)]) -> PairStep {
    if news_len == 1 && olds.len() == 1 {
        PairStep::Paired(olds[0].0)
    } else {
        PairStep::Next
    }
}

/// The containment step: the old's content sits whole inside the
/// new, on whole lines, with added bytes around; the old filling
/// the new whole is a copy, not a rework. One candidate proves the
/// pair, two reject it.
fn find_paired_old_contained(new: &str, olds: &[(usize, &str)]) -> PairStep {
    // the new span minus its trailing seam — the old must leave
    // some of it uncovered
    let span = new.strip_suffix('\n').unwrap_or(new).len();
    let mut found: Option<usize> = None;
    for &(old_index, old) in olds {
        let Some(range) = find_old_span(old, new) else { continue };
        // the old fills the new whole: a copy of the old, not a rework
        if range.start == 0 && range.end >= span {
            continue;
        }
        if found.is_some() {
            return PairStep::Reject;
        }
        found = Some(old_index);
    }
    match found {
        Some(old_index) => PairStep::Paired(old_index),
        None => PairStep::Next,
    }
}

/// The anchor step: the shared line runs above and below the
/// reworked middle — an equal blank line bridges a run without
/// weight, formatting is not signal; before the first weighted
/// shared line a rewritten edge line steps aside — a rework often
/// touches the first or the last line of the block. Strong — the shared lines
/// cover at least half of the old, two at the minimum — proves the
/// pair wherever it sits; weak — only the old right above the new,
/// the answer format puts them side by side. Two strong candidates
/// reject the block.
fn find_paired_old_anchored(new: &str, new_index: usize, olds: &[(usize, &str)]) -> PairStep {
    // the only old beside the new: the nearest one above it in the
    // scan order
    let adjacent = olds
        .iter()
        .copied()
        .filter(|&(old_index, _)| old_index < new_index)
        .map(|(old_index, _)| old_index)
        .max();
    let new_lines: Vec<&str> = new.lines().collect();
    let mut strong: Option<usize> = None;
    let mut weak: Option<usize> = None;
    for &(old_index, old) in olds {
        // the equal trimmed line runs at the head and the tail: the
        // reworked indentation of the edges does not break the run,
        // an equal blank line bridges without weight
        let old_lines: Vec<&str> = old.lines().collect();
        let limit = old_lines.len().min(new_lines.len());
        let mut prefix = 0;
        let mut prefix_weight = 0;
        // the edge debris: before the first weighted shared line, a
        // rewritten edge line steps aside — an equal blank line does
        // not spend the skip
        let mut skip = ANCHOR_EDGE_SKIP;
        while prefix < limit {
            let old_line = old_lines[prefix].trim();
            if old_line == new_lines[prefix].trim() {
                if !old_line.is_empty() {
                    prefix_weight += 1;
                }
                prefix += 1;
            } else if prefix_weight == 0 && skip > 0 {
                skip -= 1;
                prefix += 1;
            } else {
                break;
            }
        }
        let mut suffix = 0;
        let mut suffix_weight = 0;
        let mut skip = ANCHOR_EDGE_SKIP;
        while suffix < limit - prefix {
            let old_line = old_lines[old_lines.len() - 1 - suffix].trim();
            let new_line = new_lines[new_lines.len() - 1 - suffix].trim();
            if old_line == new_line {
                if !old_line.is_empty() {
                    suffix_weight += 1;
                }
                suffix += 1;
            } else if suffix_weight == 0 && skip > 0 {
                skip -= 1;
                suffix += 1;
            } else {
                break;
            }
        }
        if prefix_weight < 1 || suffix_weight < 1 {
            continue;
        }
        let floor = usize::max(2, old_lines.len() / 2);
        // the strong run covers at least half of the old, two at the
        // minimum; the copy's shared prefix consumes the whole old
        // and kills the tail
        if prefix_weight + suffix_weight >= floor {
            if strong.is_some() {
                return PairStep::Reject;
            }
            strong = Some(old_index);
        // the weak run pairs only with the old right above the new
        } else if adjacent == Some(old_index) {
            weak = Some(old_index);
        }
    }
    if let Some(old_index) = strong {
        return PairStep::Paired(old_index);
    }
    match weak {
        Some(old_index) => PairStep::Paired(old_index),
        None => PairStep::Next,
    }
}

/// The islands step: the shared trimmed lines keep their order
/// anywhere in the pair — a rework may rewrite both edges while the
/// middle survives; the anchored runs never see it. An equal blank
/// line carries no weight and never breaks the order. The matched
/// lines cover at least half of the old, two at the minimum — the
/// strong run's floor. One candidate proves the pair, two reject it.
fn find_paired_old_islands(new: &str, olds: &[(usize, &str)]) -> PairStep {
    // the weighted lines only: the blanks drop out before the walk
    let new_lines: Vec<&str> = new.lines().map(str::trim).filter(|line| !line.is_empty()).collect();
    let mut found: Option<usize> = None;
    for &(old_index, old) in olds {
        let old_lines: Vec<&str> = old.lines().map(str::trim).filter(|line| !line.is_empty()).collect();
        // the floor counts every old line, the weight — the shared
        // non-empty ones; the same arithmetic as the strong run
        let floor = usize::max(2, old.lines().count() / 2);
        if lcs_len(&old_lines, &new_lines) >= floor {
            if found.is_some() {
                return PairStep::Reject;
            }
            found = Some(old_index);
        }
    }
    match found {
        Some(old_index) => PairStep::Paired(old_index),
        None => PairStep::Next,
    }
}

/// The length of the longest common subsequence of the two lines.
fn lcs_len(a: &[&str], b: &[&str]) -> usize {
    let mut row = vec![0usize; b.len() + 1];
    for &a_line in a {
        let mut prev = 0;
        for (index, &b_line) in b.iter().enumerate() {
            let tmp = row[index + 1];
            row[index + 1] = if a_line == b_line {
                prev + 1
            } else {
                usize::max(row[index], row[index + 1])
            };
            prev = tmp;
        }
    }
    row[b.len()]
}

/// The vocabulary step, the last content proof in the order: the
/// rarest identifier-like words of the old — the words separating it
/// from the other olds, the length breaking the rarity ties — must
/// all sit in the new: the domain names survive a rework more often
/// than its lines. One candidate proves the pair, two reject it.
fn find_paired_old_words(new: &str, olds: &[(usize, &str)]) -> PairStep {
    // the identifier runs of the new: whole tokens, never fragments
    let new_words: HashSet<&str> = identifier_words(new).collect();
    // the word sets of the olds: the rarity of a word counts in how
    // many other olds it sits
    let old_sets: Vec<HashSet<&str>> = olds.iter().map(|(_, old)| identifier_words(old).collect()).collect();
    let mut found: Option<usize> = None;
    for (old_pos, &(old_index, old)) in olds.iter().enumerate() {
        // the unique qualified words of the old, the rarest first:
        // a word separating the old from its neighbors outranks the
        // shared boilerplate; the length breaks the rarity ties, the
        // stable sort keeps the first-seen order on full ties
        let mut seen: HashSet<&str> = HashSet::new();
        let mut pool: Vec<&str> = identifier_words(old).filter(|word| seen.insert(word)).collect();
        pool.sort_by_key(|word| {
            let rarity = old_sets
                .iter()
                .enumerate()
                .filter(|&(other_pos, _)| other_pos != old_pos)
                .filter(|(_, set)| set.contains(*word))
                .count();
            (rarity, std::cmp::Reverse(word.len()))
        });
        pool.truncate(PAIRED_OLD_WORDS);
        if pool.len() < PAIRED_OLD_WORDS {
            continue;
        }
        if pool.iter().all(|word| new_words.contains(word)) {
            if found.is_some() {
                return PairStep::Reject;
            }
            found = Some(old_index);
        }
    }
    match found {
        Some(old_index) => PairStep::Paired(old_index),
        None => PairStep::Next,
    }
}

/// The identifier-like words of a text: the runs of alphanumerics
/// and underscores, whole tokens never fragments; the words shorter
/// than four stay out.
fn identifier_words(text: &str) -> impl Iterator<Item = &str> {
    text.split(|c: char| !c.is_ascii_alphanumeric() && c != '_')
        .filter(|word| word.len() >= 4)
}

// ---- meta: the meta assembly and injection ------------------------------------

/// The meta of one block, injected into the fence info string; an
/// old block carries the id alone — no features, no button.
#[derive(Debug, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
struct BlockMeta {
    code_id: i32,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    features: Vec<BlockFeature>,
}

/// The new meta with its single feature — the button.
fn add_meta_new(code_id: i32, feature: BlockFeature) -> BlockMeta {
    BlockMeta {
        code_id,
        features: vec![feature],
    }
}

/// The derived markdown: the original text with the info strings
/// rebuilt — the model-written meta never survives, only the planned
/// metas go back; every other byte passes untouched.
fn inject_meta(text: &str, blocks: &[Block], metas: &[(usize, BlockMeta)]) -> String {
    let by_index: HashMap<usize, &BlockMeta> = metas.iter().map(|(index, meta)| (*index, meta)).collect();
    let mut out = String::with_capacity(text.len());
    let mut cursor = 0usize;
    for (index, block) in blocks.iter().enumerate() {
        out.push_str(&text[cursor..block.info_span.start]);
        cursor = block.info_span.end;
        let meta = by_index.get(&index).copied();
        // the derived info string: the original tokens minus any meta,
        // the planned meta appended last
        let mut info = info_parts(&block.info)
            .into_iter()
            .filter(|token| !token.starts_with("meta="))
            .collect::<Vec<_>>()
            .join(" ");
        if let Some(json) = meta.and_then(|meta| serde_json::to_string(meta).ok()) {
            if !info.is_empty() {
                info.push(' ');
            }
            info.push_str(&format!("meta='{json}'"));
        }
        out.push_str(&info);
    }
    out.push_str(&text[cursor..]);
    out
}

// ---- apply: the clicked writes ------------------------------------------------

/// The create click: the frozen slot is revalidated with the same
/// resolve as the render — an existing file or a broken anchor
/// chain refuses — then written atomically: a file that appeared
/// since the render is never overwritten.
fn apply_create(path: &str, content: &str) -> Result<String> {
    // the same verdict as the render: the slot still vacant, or the
    // answer is stale
    let slot = match resolve_target(path) {
        Some(Target::Slot(slot)) => slot,
        Some(Target::File(_)) => anyhow::bail!("The file already exists."),
        None => anyhow::bail!("The file has changed since the answer."),
    };
    if let Some(dir) = slot.parent() {
        std::fs::create_dir_all(dir)?;
    }
    // the atomic creation: the race between the resolve and the
    // write refuses too
    let mut file = std::fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&slot)
        .map_err(|err| {
            if err.kind() == std::io::ErrorKind::AlreadyExists {
                anyhow!("The file already exists.")
            } else {
                anyhow!(err)
            }
        })?;
    file.write_all(content.as_bytes())?;
    Ok(slot.to_string_lossy().into_owned())
}

/// The replace click: the old region must sit in the current file
/// exactly once, on whole lines — a changed or ambiguous file
/// refuses. That one region is spliced out, the whole new block
/// content takes its place; the write is whole-file.
fn apply_replace(path: &str, old: &str, content: &str) -> Result<String> {
    let path = PathBuf::from(path);
    let file = std::fs::read_to_string(&path).map_err(|_| anyhow!("The file has changed since the answer."))?;
    let range = find_old_span(old, &file).ok_or_else(|| anyhow!("The file has changed since the answer."))?;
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
