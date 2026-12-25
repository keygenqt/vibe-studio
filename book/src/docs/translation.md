# Translation

A dedicated model translates in the chat: your messages before the send and
the model answers after — each side on its own toggle.

![Translation](../assets/images/translation.png)

## Set it up

All in **Settings → General**:

- **Translation model** — the model that does the translating. No model set —
  the translation toggles stay hidden.
- **My messages** — the language your composer text is translated into.
- **Model answers** — the language the answers are translated into.

## In the chat

<span class="material-symbols-outlined">translate</span> **Translate** on the
composer sends your message through the translation model first — the model
receives the translation, the bubble keeps your original. The prompt view
shows what went out.

The translation view on an answer paints the translated text in the same
bubble; switching to it generates the column once and the text stores with
the message. The translation itself streams in as it is translated.

The translation prompt is an app system prompt you can edit in
[Prompts](./prompts.html).
