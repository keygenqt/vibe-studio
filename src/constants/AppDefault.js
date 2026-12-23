/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['chat', 'groups_chat', 'settings', 'workspace']
 * INFO: The UI defaults and drag bounds.
 */

// Collapsed chat bubble: the preview height of the clamped content.
export const CHAT_COLLAPSE_HEIGHT = 120

// Composer height: user-dragged, at least the minimum.
export const CHAT_INPUT_SIZE_MIN = 132
export const CHAT_INPUT_SIZE_DEFAULT = 132

// The composer grows with its content: the overflow check raises the
// height up to the cap, sending folds it back to the minimum.
export const CHAT_INPUT_SIZE_AUTO_MAX = 400

// Sidebar width: user-dragged, shared by chat and settings sidebars.
export const SIDE_BAR_SIZE_MIN = 200
export const SIDE_BAR_SIZE_MAX = 450
export const SIDE_BAR_SIZE_DEFAULT = 340

// Animation timing vs how long a success banner stays visible
export const DURATION_DEFAULT = 150
export const DURATION_AUTO_HIDE = 4000

// Loader fade-in: the transparent head before the loader becomes visible
export const LOADER_FADE_MS = 150

// Compact page mode: content width below which rows drop controls under the text.
export const COMPACT_PAGE_WIDTH = 480

// Accent theme names: each resolves to its theme pair in the theme zone.
export const ACCENTS = ['default', 'wave', 'moss', 'twilight', 'sunset']
export const ACCENT_DEFAULT = ACCENTS[0]

// App font names: each resolves to its font stack in the theme zone.
export const FONTS = ['default', 'arimo', 'montserrat', 'nunito', 'rubik']
export const FONT_DEFAULT = FONTS[0]

// UI locales: native titles, the names are not translated.
export const LANGUAGES = [
  { value: 'ru', title: 'Русский' },
  { value: 'en', title: 'English' },
  { value: 'cn', title: '中文' },
]

// UI locales: the cycle order of the bar language switch.
export const LOCALES = LANGUAGES.map(language => language.value)

// Cache reset flash: the old cache stands and the drop against it
// crosses the jump; a zeroed cache after a warm one is the reset too.
export const CACHE_RESET_JUMP = 10000

// Code copy: how long a copied code block header keeps the gray tint.
export const CODE_COPY_MS = 60000

// Settings UI defaults: applied to the untouched (null) stored values.
export const THEME_DEFAULT = 'system'
export const LOCALE_DEFAULT = LOCALES[0]
export const CHAT_STREAMING_DEFAULT = true
export const NOTIFICATIONS_DEFAULT = true
export const CHAT_FONT_SIZE_DEFAULT = 15
export const TRANSLATE_LOCALE_DEFAULT = LOCALES[0]
