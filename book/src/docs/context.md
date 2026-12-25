# Context

You decide what the model sees. Every send assembles a context from pieces
you control — the composer marks what is picked, the prompt view shows the
result.

![Context](../assets/images/context.png)

## What assembles into a send

- The **system prompt** of the group, plus the model's own one.
- The **chat history** — what you sent and what the model answered.
- The **attachments** of this send.
- Your **question**.

Global keys in the prompts resolve to real facts before the send; with
**Expand links** on, the pages named in your message are fetched and handed
over as text.

## Inspect the prompt

<span class="material-symbols-outlined">data_object</span> The prompt view on
a user bubble shows the message the model actually received — keys resolved,
attachments listed. The model got exactly that, nothing more.

## The context limit

Set the limit in the settings, in thousands of tokens (100 = 100k). When an
answer's call crosses it, a dashed warning plate appears in the history —
**Context limit reached**.

The stats tooltip paints the context against the limit as a progress bar; the
breakdown separates the cache hits from the fresh input.

## The token stats

<span class="material-symbols-outlined">speed</span> The stats line in the
composer holds the measured facts of the chat, hover opens the breakdown:

- **Context** — the full input of the last call, cache included.
- **Output** — everything the model generated: answers, thinking, and the
  artifacts (summary, compression, translation).
- **Speed** — tokens per second, when the host reports it.
- **Messages** and **Attachments** — the chat totals.

Only the measured facts paint: what the provider did not report stays out.

## The cache

Providers cache the shared prompt prefix: a warm cache makes the next send
cheaper. The **Cache** figure in the tooltip shows the hits; the cache line
paints red when the fresh answer's cache share collapsed against the previous
one — a reset happened. Deleting or resending a message rewinds the history,
so the dialog warns the cache will probably reset.

## Compress

<span class="material-symbols-outlined">compress</span> **Compress** folds the
whole history into one **Context** bubble — the context base. The chat starts
a new session from this base; the action cannot be undone. The compression
prompt is an app system prompt you can edit in
[Prompts](./prompts.html); with a heavy task model set, the dialog offers the
switch between the heavy model and the chat's one.
