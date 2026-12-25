# Chat Groups

Groups are folders for chats: collect chats by topic so the sidebar does not
turn into a mess. A group shares one model and a system prompt — every chat
inside answers in the same style. A distinct color and icon help you find
what you need at a glance.

<span class="material-symbols-outlined">forum</span> The group settings live
in **Settings → Chat groups**.

![Groups](../assets/images/groups.png)

## The sidebar

The sidebar lists the groups top to bottom, each with its avatar, name and
model. Under the header the group keeps its chats with a connector line; more
than three collapse into **More n** and unfold on click.

- Pick a group to make it active; the chats below follow.
- <span class="material-symbols-outlined">expand_more</span> Collapse /
  expand hides the group with its chats until you need them.
- The sidebar itself collapses from the rail — the same button brings it back.

## Manage groups

<span class="material-symbols-outlined">add</span> **Add group** opens the
form. The groups reorder by drag on the settings list, and the sidebar follows
the order.

Every group carries:

- **Name** — required.
- **Model** — required; pick from the models you activated in
  [Providers](./providers.html). No models yet — the form tells you first.
- **System prompt** — optional; every chat of the group rides it.
- **Color** — Teal, Wave, Moss, Twilight or Sunset; Default keeps the accent.
- **Icon** — Code, Science, Work, School, Favorite, Star, Lightbulb, Forum,
  Event, Smart Toy; Default renders the first letter.

Saving a group with a changed model clears the drafts of all its chats. When
the group's model later disappears from the live catalog, the chat area shows
**Set the group model** — the edit form is one click away.

## Delete or clear

- <span class="material-symbols-outlined">delete</span> **Delete** removes the
  group with everything inside. The dialog confirms first.
- **Clear** removes all chats of the group with their history; the group
  stays. The button appears when the group has chats.
