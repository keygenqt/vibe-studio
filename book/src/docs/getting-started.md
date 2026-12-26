# Getting Started

## Install

Prebuilt builds are published on the
[GitHub Releases](https://github.com/keygenqt/vibe-studio/releases/latest)
page — pick the build for your platform:

- **macOS** — dmg
- **Debian / Ubuntu** — deb
- **Fedora / openSUSE** — rpm
- **other Linux** — AppImage

Install it as a regular app. The macOS build is unsigned in the beta —
Gatekeeper reports it as damaged; clear the quarantine flag with one
command:

```bash
xattr -dr com.apple.quarantine /Applications/Vibe\ Studio.app
```

Prefer building yourself? See [Build from Source](./build-from-source.html).

## First launch

The app greets you with a short tour: what a provider is, where the settings
live, how chat groups work. Four steps — you can skip them at any moment and
pick the details up later in this book.

## Connect a provider

Everything starts with a provider: it connects the app to models — cloud ones
via API or local ones running on your machine.

1. Open **Settings → Providers** and pick **Connect another provider**.
2. Choose the provider kind — Ollama, OpenAI, DeepSeek, Qwen, Moonshot, Zhipu,
   Yandex or GigaChat. The name and the host prefill from the kind.
3. Fill in the **API key** if the host requires one. Yandex additionally asks
   for the **Project** (folder ID).
4. Save, then pick **Sync models**: the app reads the live model catalog from
   the host. Search, toggle the models you need, save.

## Create a group

Groups are folders for chats: a group shares one model and a system prompt —
every chat inside answers in the same style.

1. Open **Settings → Chat groups** and pick **Add group**.
2. Set the **Name**, pick the **Model** from the synced ones, write a
   **System prompt** if you want.
3. Pick a **Color** and an **Icon** to spot the group at a glance, and save.

## Send the first message

1. Pick the group in the sidebar and press **Add chat**.
2. Type a message and press <kbd>Enter</kbd> (<kbd>Shift</kbd>+<kbd>Enter</kbd>
   starts a new line). The answer streams in as it is generated — that can be
   turned off in the settings.

The chat is your workspace from here: attach files, insert prompts, translate
answers — the rest of this book walks through each of these.
