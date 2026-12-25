# Prompts

The prompts live in **Settings → Prompts** in three kinds; the chip on each
card names it:

- <span class="material-symbols-outlined">edit_note</span> **custom** — your
  prompts. **Add prompt** creates one: a **Key** (lowercase letters, digits
  and `_`) and the prompt text. The list reorders by drag — the order is the
  order of the composer menu.
- <span class="material-symbols-outlined">public</span> **global** — the app
  global context, the global rules applied to every model answer. Edit the
  text to your taste; **Reset** brings the built-in one back.
- <span class="material-symbols-outlined">settings</span> **system** — the
  service prompts behind the app tasks: text translation, the answer summary,
  chat history compression, chat name generation. Each is editable the same
  way; **Reset** restores the built-in text.

![Prompts](../assets/images/prompts.png)

## Global keys

The keys plate above the forms lists the global keys — the facts the app
resolves before the send. <span class="material-symbols-outlined">content_copy</span>
A click on a key copies it in the `{name}` form, ready to paste into a prompt
text. The system prompts also carry their own template variables, listed on
the same plate.

## In the chat

<span class="material-symbols-outlined">edit_note</span> **Insert prompt** on
the composer opens your custom prompts as a menu: the key as the title, the
text as the preview. The picked text lands at the cursor — edit it before
sending. See [Composer](./composer.html).
