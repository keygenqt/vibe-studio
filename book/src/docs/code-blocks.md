# Code Blocks

The model answers with fenced code blocks — each one framed with a header
that carries the language and the actions.

![Code Blocks](../assets/images/code-blocks.png)

## The header

- The language icon: picked by the fence language, or by the file extension
  when the model names a path. An unknown language falls back to a plain
  framed block.
- The caption: the path the model declared (`src/parser.rs`) or the language
  name.
- The alternating tint of the headers helps to tell the blocks apart in a
  long answer.

## The actions

- <span class="material-symbols-outlined">content_copy</span> **Copy** — the
  block header grays out for a while, so you see which blocks you already
  copied.
- <span class="material-symbols-outlined">save_alt</span> **Download** — saves
  the snippet into Downloads; the fence language becomes the file extension.
- <span class="material-symbols-outlined">launch</span> **Open in IDE** —
  appears when the model declared a path: the app resolves the file on disk
  and opens it in your IDE with the snippet ready to land. The failure
  surfaces in a toast.
- <span class="material-symbols-outlined">find_replace</span> **Apply** — for
  blocks the model marked as a change: **create** a new file or **replace**
  the block the edit came from. The applied block grays out, the same paint
  marks its source on a replace.
- <span class="material-symbols-outlined">open_in_new</span> **Preview** —
  HTML blocks open in the browser.
- <span class="material-symbols-outlined">vertical_align_top</span> — jump to
  the block top, handy inside a long snippet.

## The path statuses

When the model names a path, the app checks it against the disk — the
existing file, the vacant slot and the not-found path look different, so you
see at a glance what an edit touches before you apply it.

## CSV as a table

A `csv` block renders as a table — the first row paints as the header. The
copy action keeps the raw csv text.
