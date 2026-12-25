# Attachments

Attachments ride with the message: files and images the model receives
together with your text.

![Attachments](../assets/images/attachments.png)

## Attach something

Three ways to attach:

- <span class="material-symbols-outlined">attach_file</span> **Attach file** —
  the file picker, multiple files at once.
- Drag and drop onto the composer — the drop zone lights up green. Folders
  drop as their files; duplicates and missing paths are dropped too.
- Paste from the clipboard — files and images land as attachments, text
  pastes at the cursor.

## The draft bar

The attached files sit in a bar above the send button as chips: the name, the
size, the full path on hover. **Clear all** drops the whole draft; the
dialog reminds that the message is not sent yet.

## Limits and rejection

Two limits live in the settings — per file and per send, in MB. A file that
does not pass is rejected before it enters the draft, with a toast naming
it:

- **too large** — over the per-file limit; the chip of a borderline file
  tints toward the limit.
- **unsupported type** — the send cannot carry this content.
- **no vision** — an image for a model that does not accept images; the
  capability badges on the model card tell beforehand.

After the send the attachments store with the message: the chips return on
the bubble, a click opens the file with the OS.

Saving a group with a changed model clears the drafts of all its chats —
the gate facts changed, the drafts start fresh.
