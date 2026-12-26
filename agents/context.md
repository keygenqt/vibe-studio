# AGENTS.md — context

The tag system: fixed group tags and INFO one-liners; the scanner is
`context/context.js`. Tags give an assistant the project slice it needs
instead of the whole tree.

## Groups

- A group is a cross-layer block of the project: files of every layer
  working on one feature — Rust, the UI layer, React. A group name is
  the block name, snake_case.
- A file works with a group — it carries the group's tag; with several
  — several tags. A file taking part in every group is `global`: it
  lands in every slice's output. A file outside the groups is `misc`;
  the project keeps no orphan files, so `misc` is rare.
- The catalog is fixed and wired into the scanner. A new group is a
  maintainer's deliberate step: one commit into the scanner constant
  and here.
- Coverage is hard: `--check` fails on an untagged file, on a tag
  outside the catalog, on a conflict (tagged in json and in the
  header), on a dead json entry, on TAGS without SPDX, and on INFO
  longer than 50 characters.

### Catalog

**Groups**

- `app` — app startup, OS facts, the window, onboarding
- `chat` — chats, message history, attachments, streams
- `groups_chat` — chat groups, their chats and the sidebar
- `prompts` — prompts: rows, templates, global keys
- `providers` — providers, models, catalogs and defaults
- `settings` — user preferences
- `workspace` — the shell environment

**Spec**

- `global` — takes part in every group, joins every slice
- `misc` — outside the groups

## Format

- The file header is the SPDX lines, a `TAGS: ['group', ...]` line and
  an `INFO:` line; each is a single line, no wrapping. In-file tags are
  for `.js/.jsx/.rs`; every other file is a resident of
  `context/context.json`.
- `INFO` — a meaningful phrase about the file, up to 50 characters:
  the file's role, not a feature list — the tags hold them. Every
  taggable file carries one; the tree shows it by default.
- A json key carrying `*` is a glob: `*` matches within one path segment,
  an exact key wins over a glob, a glob matching nothing is an error.
- A json value is an object `{"tags": [...], "info": "..."}`; `info`
  is optional, the limit and the style are the same.

## Invocation

```bash
node context/context.js                    # the tree of all files with tags and INFO
node context/context.js --groups app,chat  # the slice of the groups together with global
node context/context.js --check            # coverage, tags, INFO, dead entries
```
