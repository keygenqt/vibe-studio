# Changelog

All notable changes to Vibe Studio will be documented in this file.

## [0.0.1] - 2026-12-26

### ⚡ Refactoring

- Move alert components to dedicated alerts module and block group chat save without models
- Drop the window focus dim, keep the focus hook for reuse

### 🐛 Fixes

- Refocus chat input after message sending completes
- Preserve line breaks in chat message text
- Chat scroll follows the bottom and the composer grows with its draft
- Skip hidden files and directories when expanding a dropped directory into attachments
- Chat composer overgrows the window — the auto-growth machinery goes away, InputView owns the whole composer block
- Settle the refactoring audit — early-return gates, provider redirect, composer clear, rename refresh, defaults catalog shape
- Paint the persisted theme background before the app loads, removing the startup flash
- Apply the language from the settings copy and the color scheme to the native widgets
- Save commands return the saved entity and routed rows survive block events
- Composer and sidebar sizing — reliable drag via pointer capture, content-driven growth with an honest reconcile, fold-to-min on send
- Chat scroll jumps — keep the scroll memory only under the released follow
- Unify the frontend component structure and make chat bubble theming consistent across accents
- Glm-5.4 effort values, success-alert scroll, loader centering
- Center the loader by scoping flex stretching to the scroll zone
- Reasoning effort end to end, model form success plate, clipboard file detection and Open Sans typography
- Linux bar buttons background, loader on chat switch and startup, styled router error fallback
- Allow nullable effort in the model form validation
- Stabilize chat scroll follow at stream end
- Make chat stats show full context/output token sums and flash on provider cache reset
- Handle missing group model in chat area, replace assistant wording with chat, add create-chat placeholder action
- Render cancelled answers as markdown with the warning tone and divider
- Nudge code block geometry after lazy markdown upgrade to wake the webview scroll state
- Harden chat stream closing, late-chunk guards, composer size, and compress state emission
- Cap the chat attachments bar with a scrollable zone for long attachment lists
- Keep the cache reset highlight recomputed per answer instead of a timed flash
- Make the cache reset a hard warm-to-cold jump event and grow the composer while streaming
- Hide attachment chips in the prompt view
- Deliver the first click on an inactive window to the webview
- Rework message action buttons into explicit handler-driven props
- Move action button
- Label merged system prompts and order them group, model, global
- Fall back to the fence language icon when the path extension has none and extend the LangIcon alias map
- Store the substituted prompt text instead of the template with tokens
- Keep pasted text intact by dropping the path-to-files clipboard heuristic
- Pair old/new code blocks by localized fence labels in ru and cn
- Guard follow re-arm by scroll direction in ScrollArea watcher
- Hide chat scroll jump buttons when the history area does not overflow
- Change landing paddings media
- License file path in the bundle config

### 📚 Documentation

- Require per-item fetch by id instead of list derivation
- Regenerate the changelog body

### 🚀 Features

- Start app, go!
- Base layouts
- App state on SQLite — theme and sidebar persisted through the Rust core, thin Tauri shell and React UI
- Add stats.sh script
- Task-based tag system in agents and tags
- Add state workspace and size input bar
- Refactoring
- Add provider and model settings pages with nested routing and form validation
- Centralize route constants and navigation helpers and add model configuration form
- Add models list page and provider model cards with delete confirmation
- Add provider management and persist theme and locale in workspace state
- Delegate provider save/delete to form and add reusable alert components
- Add wait state and cached provider data to provider and model pages, localize management ui
- Fetch provider model catalog in models page and make api keys optional for all providers
- Add persistent provider model catalog with save and validation alerts
- Replay settings navigation transition and remove duplicate model name from subtitle
- Refactoring rust
- Refactoring tauri/ui
- Refactoring ui
- Add chat groups, rework providers to single-row fetch, and simplify the data loader
- Add chat crud and grouped chats sidebar with delete and empty states
- Add collapsible chat groups and active chat selection in sidebar
- Add chat page with message composer and route-driven active chat
- Group_chat history
- Add persistent chat history and message sending with scrollable history view
- Project tree by tags with file info, add check script
- Include file info in default tree output
- INFO line in every js/jsx/rs header and tree.sh INFO by default
- Add Yandex and GigaChat providers with per-provider project field
- Expand general page into preferences sections and add group view components
- Add persistent user settings and use them for theme, accent, and model selection
- Add ai-powered chat renaming and page-scoped snackbar components
- Stream chat answers with live deltas, per-message statuses and cancellation
- Add chat composer with quick actions and split user/model message rendering
- Chat usage stats line — tokens, tokens/s and message count
- Replace manual save with debounced autosave and inline error snackbar
- Cross-platform clipboard in core with text, files and images, wired into the chat copy and paste
- Delete and resend a chat message with the history below it
- Translate model answers and apply the chat font size
- Show stored translations expanded by default
- Translate the user message before sending with the composer translate toggle
- Update generating status text to thinking in english, chinese, and russian locales
- Render model answers and translations as markdown with code highlighting, code block copy and browser-safe external links
- Debugging and refactoring of the chat 1
- Message bubble show_type views, per-feature token stats, markdown polish
- Add scrollable markdown tables and reorganize message action buttons
- Collapsible chat message bubbles with persisted collapsed state
- Add feature chat comporess
- Improve chat auto-naming with prior names and initialize collapsed state at insert
- Add pausable exact follow and finalize live stream on completed answer
- Add diff and install scripts, split dev and release data dirs
- Chat attachments with drag and drop of files and directories
- Add --reset flag to clear state database and build cache before install
- Chat context limit with a warning plate when reached
- Adapt studio-cluster to vibe-cluster 0.2.1 — capabilities matrix and embedded-rules client factory
- Replace per-feature model flags with unified capability matrix and context length badges
- Copy button on non-highlighted fenced code blocks
- Chat usage stats with per-call input breakdown, weighted average speed and prompt cache check logging
- Themed tooltip and stats view with context limit
- Carry only provider-reported token facts through the stack, dropping the own estimator and estimates-based UI.
- Reasoning knobs — effort / reasoning_max_tokens / think on the model row, task calls and the chat composer
- Start refactoring js/core
- Rework core blocks into per-meaning hooks with block barrels, a pure ui state block, and workspace-owned theme choice
- Unified event pipeline with type-driven payloads and a single startup gate
- Unified event pipeline, camelCase wire and block-owned pages with a single startup gate
- Restructure studio crates — flat pub_* API surfaces, table-named state files and services/utils split
- Linux support — frameless window with own title bar and controls, rounded frame, platform facts, font and resize fixes
- Resolve attachment drafts in Rust; chips gain path tooltip and confirmed clear-all
- Add app-wide font selection to appearance settings
- Group avatar icon and color scheme with per-theme rendering
- Live thinking preview with auto switch to the answer view, stream timer and outlined chat bubbles
- Update secondary accent colors across themes and soften Twilight primary
- Throttle chat stream commits to reduce markdown reparse cost
- Add elixir, erlang and haskell syntax highlighting
- Gate sidebar collapse to the main section and add drag reorder for groups and providers
- Add bubble step navigation with code block scroll and disabled step buttons in chat title bar
- Copy chat bubbles to clipboard on the Rust side, add image fact blocks to the prompt, share one clipboard context
- Open stored attachments with the OS default app from chat history
- Per-chat attachment drafts with limit, type and vision gating, size-based chip tint and configurable attachment limits
- Holiday-themed thinking icon in the chat stream previews
- Persist composer quick toggles in the ui store across chat switches
- Expand http links in chat sends into prompt parts with fetched page text and images
- Prompt view of user messages, clean text copy, single prompt assembly point
- Add manual chat rename dialog and name generation from the first and last messages
- Remove the summary action from the user message bubble
- Add first-run onboarding walkthrough with the workspace onboarded flag
- Onboarding language switch button in the title bars
- Add the raw markdown source view toggle to the model bubble
- Csv table render, html open in browser and blocks download
- Add toast stack with severity snackbars and saved-file path toasts
- Clear copied code block header tint for CODE_COPY_MS after copy
- Code block meta with apply buttons for model-marked code blocks
- Add prompts section with system/custom prompt management and template overrides
- Improve code block apply — create with missing directories, copy-like feedback, quote-aware fence tokens, relaxed replace pairing
- Add custom prompt insertion to the chat composer via quick actions menu
- Enhance code blocks with language icons, IDE open, and home-folded captions
- Stamp the finished send in the chat store and show the capped idle counter in the composer
- Stamp the idle base at the send gesture and merge the stream timer into the always-mounted IdleTimer
- Extend code block meta search with vocabulary pairing and stricter apply validation
- Add global prompt keys with tiered substitution in prompts and a keys plate in the forms
- Move template variables into the prompt keys plate and rename it PromptKeysPlate
- Extend the code block pairing with labeled, islands, rarity and leftover verdicts
- Parallel chat streams across chats with per-chat cancel scopes
- Copy prompt keys to the clipboard on click with the accent flash
- Add clear action to the group form that deletes all chats of the group
- Optional model parameters — null rides as not sent, send checkboxes on the strict OpenAI family
- Expand the app global prompt with the answer, code and edit-block rules
- Add os to gloabl prommpt
- Replace task tags with fixed group catalog and INFO contract
- Start book
- Polish docs styling with terminal code blocks, sidebar pills and accent headings
- Require verbatim Old blocks in prompt, use OpenInBrowser icon
- Add screenshots and landing cards to the first book release

