# Composer

The composer sits at the bottom of the chat: type a message, tune the send,
press <span class="material-symbols-outlined">send</span>. **Enter** sends,
**Shift**+**Enter** starts a new line. While the answer streams the button
turns into <span class="material-symbols-outlined">stop</span> — a press
cancels the generation, and what arrived stays marked cancelled.

The composer is resizable: drag its top edge, the height persists. It grows
with the text you type up to a cap — and folds back to the minimum when you
send.

![Composer](../assets/images/composer.png)

## Quick actions

The toggle row on the left of the composer:

- <span class="material-symbols-outlined">attach_file</span> **Attach file** —
  opens the file picker; a badge counts the attached files. See
  [Attachments](./attachments.html).
- <span class="material-symbols-outlined">translate</span> **Translate** —
  sends your message through the translation model first; available when the
  model is set. See [Translation](./translation.html).
- <span class="material-symbols-outlined">link</span> **Expand links** — the
  app fetches the web pages named in your message and hands their content to
  the model as context.
- <span class="material-symbols-outlined">edit_note</span> **Insert prompt** —
  your saved prompts in a menu; the picked one lands at the cursor. See
  [Prompts](./prompts.html).

The toggles survive page switches: pick them once, they stay for the next
sends.

## Model knobs

When the group's model carries reasoning, the composer shows its knobs; a
click opens the model settings:

- **Effort** — the reasoning effort level.
- **Reasoning** — Enabled or Disabled.

## The stats line

On the right the composer shows a small counter and, when the chat has
answers, the token stats: context and output at a glance, the breakdown on
hover — [Context](./context.html) explains every figure. A red line warns
that the provider's cache went cold.
