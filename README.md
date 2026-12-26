# Vibe Studio

![preview.png](data/preview_2.png)

A fast, lightweight studio for working with LLMs.

Existing LLM studios I tried are slow and overloaded. Vibe Studio is an
attempt at the opposite: a thin desktop client with a Rust backend, built
for speed. The UI is React for now — a cross-platform layer that may
eventually become fully native.

> The app is in active development — beta. Star the repo and watch the
> releases if you want to follow along.

## Stack

- [Tauri 2](https://v2.tauri.app/) — desktop shell (Rust + system webview)
- Rust — backend
- React 19 + MUI 7 — UI
- Redux Toolkit, React Router, i18next (ru / en / cn)

## Download

Prebuilt builds are published on the
[GitHub Releases](https://github.com/keygenqt/vibe-studio/releases/latest)
page: macOS (dmg) and Linux (deb, rpm, AppImage).

## Build from source

Prerequisites, the submodule and the install/dev commands — in the
[book](https://vibe-studio.keygenqt.com/docs/build-from-source.html).
