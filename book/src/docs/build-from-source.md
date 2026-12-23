# Build from Source

<!-- @todo: verify the commands on a fresh machine before release -->

## Requirements

- Rust
- Node.js
- The [Tauri 2 prerequisites](https://tauri.app/start/prerequisites/) for your
  platform

## Install

```bash
git clone --recurse-submodules https://github.com/keygenqt/vibe-studio
cd vibe-studio
npm install
./scripts/install.sh
```

The script builds the release app and installs it (macOS and Linux) with its
own data dir. Run it with `--reset` to drop its database and the build cache
first.

## Development

The dev application starts without installing:

```bash
./scripts/run.sh
```

A fresh clone needs the submodules once:
`git submodule update --init` (the clone command above already carries
`--recurse-submodules`).

If the app ever ends up in a broken state, `./scripts/reset.sh` removes the
build artifacts, the dependencies and the state database.
