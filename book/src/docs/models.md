# Models

A model page opens from a provider's list —
<span class="material-symbols-outlined">settings</span> the settings tune how
the app talks to this model. The header carries the model name, the provider
and the host.

![Models](../assets/images/models.png)

## What the card tells

The model cards show the capability badges and the context length: accepts
text, understands images, reasoning, tool calling — what the host reported
about the model. The badges on the group's model sit near the composer too.

## The form

- **Name** — the display name; empty keeps the original.
- **System prompt** — the model's own one, riding every send of every chat
  that uses the model, after the group's prompt.

## The parameters

The sampling parameters follow: Temperature, Top P, Min P, Top K, Seed,
Num ctx, Num predict, Stop sequences. The bounds come from the model's
specification — a value outside the range is caught by validation before the
save.

For the OpenAI family each parameter carries a **Send** checkbox: unchecked,
the parameter rides as null and is not sent at all — the host applies its own
default. Checked, the field returns the catalog default into the field, ready
to edit. The other families send every parameter they know.

## The reasoning knobs

The models whose capability matrix carries reasoning get their knobs:

- **Reasoning effort** — the effort level, a select filled from the model's
  spec (the cloud schemas).
- **Reasoning (think)** — On or Off (Ollama).
- **Reasoning token limit** — the cap of the reasoning tokens.

The composer shows the set knobs of the group's model — see
[Composer](./composer.html).
