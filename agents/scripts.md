# AGENTS.md — scripts

Shell utilities of the project. A tool for humans — not application
logic.

## Rules

- A script starts with `source common.sh` and `setup_root`: the work
  always happens from the repository root, no matter where the
  script was launched from.

## List

- `check.sh` — project checks: cargo check and tag coverage.
- `common.sh` — common base: shared features for the other scripts.
- `format.sh` — formats the project, rust & js.
- `reset.sh` — full reset of the project: build artifacts, dependencies and the state database.
- `run.sh` — quick launch of the dev application.
- `stats.sh` — code statistics with filters.
- `tree.sh` — project tree: a thin proxy over `context/context.js`, its
  flags pass through; every file line carries the INFO.
- `diff.sh` — dumps the working diff with untracked files into changes.log.
- `install.sh` — builds and installs the release app (macOS, Linux) with its own data dir;
  `--reset` drops its database and the build cache first.
- `release.sh` — cuts a release: checks versions against the tag, regenerates
  the changelog, tags and pushes — the tag push triggers the workflow.
