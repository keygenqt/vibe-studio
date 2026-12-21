# AGENTS.md — book

User-facing documentation of the project, built with mdBook.

## Rules

- The docs are for the app user: a page tells what the person sees
  and does; internals — architecture, crates, code — are not its
  subject.
- Only applicable content lands in the docs: an enumeration — when
  the reader uses it, a fact — when the reader has somewhere to
  apply it; the rest is noise.
- A page is self-sufficient: a feature is described on one page,
  pages do not overlap. A feature edit is an edit on one page: a
  change that pulls in a second page is a sign of overlap.
- Context of another page is a link, not a copy: a copy drifts
  apart at the first edit.
- One concept — one term across the book: to the reader a synonym
  is a different thing.
- A page is compact and dense: no filler, no loss.
- An instruction is verified on the running app: a broken scenario
  in the docs is worse than its absence.
