# Providers

A provider connects the app to models — cloud ones via API or local ones
running on your machine. You can set up several providers, each with its own
list of models. The settings live in **Settings → Providers**.

<span class="material-symbols-outlined">add</span> **Connect another
provider** opens the form.

![Providers](../assets/images/providers.png)

## The kinds

The kind picker offers the catalog:

- **Ollama** — local models on your machine.
- **OpenAI**, **DeepSeek**, **Qwen**, **Moonshot**, **Zhipu**, **GigaChat** —
  cloud APIs.
- **Yandex** — a cloud API that additionally asks for the **Project**
  (folder ID).

The name and the host prefill from the kind — for Ollama the default local
host is already in place; for the cloud kinds the API key field waits for
your key (leave it empty if the host does not require one).

## The form

- **Name** — yours to choose; the list shows it.
- **Host** — required, a valid URL.
- **API key** — optional.
- **Project** — Yandex only.

## Models

<span class="material-symbols-outlined">sync</span> **Sync models** reads the
live model catalog from the host: search, toggle the models you need — the
card shows the capabilities and the context length of each — and save. The
synced list lives on the provider page; a click on a model opens its
settings. See [Models](./models.html).

## The list

The providers reorder by drag; the order carries into the model pickers
across the app. <span class="material-symbols-outlined">delete</span>
**Delete** removes the provider with its models — the dialog confirms first.
