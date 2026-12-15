/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['misc']
 * INFO: Shared UI helpers: locales, backend messages, form submit, validators, clamp, holiday icon.
 */

// the holiday icon cache: resolved once per app run
let thinkingIconCache = null

export const AppUtils = {
  // the chat page locales for the Intl date-time formatting
  locales: { ru: 'ru', en: 'en', cn: 'zh-CN' },

  // the home prefix folds into `~`: only the exact `home/` head
  // matches — other paths return as is; empty home keeps the path
  pathFormat: function (path, home) {
    if (!home || !path?.startsWith(`${home}/`)) return path
    return `~/${path.slice(home.length + 1)}`
  },

  // the display name of a fence language: the canonical spelling
  // wins, an unknown one is capitalized as is
  languageFormat: function (language) {
    const names = {
      bash: 'Bash',
      sh: 'Bash',
      shell: 'Bash',
      batch: 'Batch',
      bat: 'Batch',
      cmd: 'Batch',
      c: 'C',
      cpp: 'C++',
      'c++': 'C++',
      cplusplus: 'C++',
      csharp: 'C#',
      cs: 'C#',
      css: 'CSS',
      html: 'HTML',
      java: 'Java',
      javascript: 'JavaScript',
      js: 'JavaScript',
      json: 'JSON',
      jsx: 'JSX',
      tsx: 'TSX',
      kotlin: 'Kotlin',
      kt: 'Kotlin',
      markdown: 'Markdown',
      md: 'Markdown',
      php: 'PHP',
      python: 'Python',
      py: 'Python',
      ruby: 'Ruby',
      rb: 'Ruby',
      rust: 'Rust',
      rs: 'Rust',
      sql: 'SQL',
      csv: 'CSV',
      swift: 'Swift',
      toml: 'TOML',
      typescript: 'TypeScript',
      ts: 'TypeScript',
      xml: 'XML',
      svg: 'XML',
      yaml: 'YAML',
      yml: 'YAML',
      zig: 'Zig',
      dart: 'Dart',
      docker: 'Docker',
      dockerfile: 'Docker',
      elixir: 'Elixir',
      ex: 'Elixir',
      exs: 'Elixir',
      erlang: 'Erlang',
      erl: 'Erlang',
      go: 'Go',
      haskell: 'Haskell',
      hs: 'Haskell',
      diff: 'Diff',
    }
    const key = (language ?? '').toLowerCase()
    if (!key) return ''
    return names[key] ?? key.charAt(0).toUpperCase() + key.slice(1)
  },

  // the Rust message is the i18n key: unknown messages fall back to the raw string
  backendMessage: function (t, error) {
    const message = error.message ?? String(error)
    return t(message) === message ? message : t(message)
  },

  // the form submit pipeline: clears the submit error, shows the saved
  // status, maps a backend error onto the submit field;
  // resolves with the Rust answer on success, undefined on error
  submitForm: async function (t, helpers, save) {
    const { setErrors, setSubmitting, setStatus } = helpers
    setErrors({ submit: null })
    setStatus(undefined)
    try {
      const saved = await save()
      setStatus({ saved: true })
      return saved
    } catch (error) {
      setErrors({ submit: AppUtils.backendMessage(t, error) })
    } finally {
      setSubmitting(false)
    }
  },

  // Rust keeps values as sent; bounds are a UI shell policy
  clamp: function (value, min, max) {
    return Math.round(Math.min(max, Math.max(min, value)))
  },

  // empty is valid, whitespace-only is not
  notBlank: function (value) {
    return !value || value.trim() !== ''
  },

  // parses only absolute URLs with a host
  validUrl: function (value) {
    try {
      return Boolean(new URL(value).hostname)
    } catch {
      return false
    }
  },

  // the csv rows per RFC 4180: quoted fields, escaped quotes, commas
  // and newlines inside quotes; null when the data does not fit a table
  csvRows: function (text) {
    const rows = []
    let row = []
    let field = ''
    let quoted = false
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]
      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"'
            i++
          } else {
            quoted = false
          }
        } else {
          field += ch
        }
      } else if (ch === '"') {
        quoted = true
      } else if (ch === ',') {
        row.push(field)
        field = ''
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++
        row.push(field)
        rows.push(row)
        row = []
        field = ''
      } else {
        field += ch
      }
    }
    row.push(field)
    rows.push(row)
    // the blank lines are noise: the trailing newline drops with them
    const kept = rows.filter(cells => !(cells.length === 1 && cells[0].trim() === ''))
    // a single column is a mislabeled text, a ragged row is a broken
    // quote or a mid-flight stream line — the caller keeps the plain view
    if (kept.length === 0 || kept[0].length < 2) return null
    const width = kept[0].length
    return kept.every(cells => cells.length === width) ? kept : null
  },

  // the last complete sentence: letterless debris (numbering,
  // dividers) is skipped, a long one is capped with an ellipsis
  lastSentence: function (thinking, maxLength = 100) {
    const parts = thinking.match(/[^.!?…。？！]+[.!?…。？！]+/g) ?? []
    for (let i = parts.length - 1; i >= 0; i--) {
      const sentence = parts[i].trim()
      if (!/\p{L}/u.test(sentence)) continue
      return sentence.length > maxLength ? `${sentence.slice(0, maxLength)}...` : sentence
    }
    return ''
  },

  // the chat message time: "03:23"
  formatTime: function (language, createdAt) {
    return new Intl.DateTimeFormat(this.locales[language] ?? 'en', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(createdAt))
  },

  // the thinking icon: the holiday dates swap the default thinker —
  // rows are [start, end, icon], inclusive 'MM-DD' of the local date
  thinkingIcon: function () {
    if (thinkingIconCache) return thinkingIconCache
    const now = new Date()
    const day = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const rows = [
      ['01-01', '01-03', '🎄'],
      ['02-23', '02-23', '🎖️'],
      ['03-08', '03-08', '🌷'],
      ['04-12', '04-12', '🚀'],
      ['05-09', '05-09', '🪖'],
      ['10-31', '10-31', '🎃'],
    ]
    const hit = rows.find(([start, end]) => day >= start && day <= end)
    thinkingIconCache = hit ? hit[2] : '🤔'
    return thinkingIconCache
  },

  // the number in a human form: 817 → "817", 49200 → "49.2K",
  // 49152 → "49.2K", 2_400_000 → "2.4M", 36.43 → "36.4"
  human: function (value) {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
    if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}K`
    return Number.isInteger(value) ? String(value) : value.toFixed(1)
  },

  // the byte size: 817 → "817 B", 49152 → "48 KB", 2_400_000 → "2.3 MB"
  // — binary units
  humanBytes: function (value) {
    if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`
    if (value >= 1024) return `${Math.round(value / 1024)} KB`
    return `${value} B`
  },

  // the attachment size share of the limit names the chip border color;
  // the fractions hold at a 1 MB limit: 1 KB, 10 KB, 100 KB, 500 KB
  attachmentBand: function (size, limitBytes) {
    const share = size / limitBytes
    if (share > 500 / 1024) return 'error'
    if (share > 100 / 1024) return 'warning'
    if (share > 10 / 1024) return 'info'
    if (share > 1 / 1024) return 'success'
    return 'neutral'
  },

  // the relative luminance of a hex color: the WCAG formula, dark below the midpoint
  isDark: function (color) {
    const hex = color.replace('#', '')
    const channel = shift => parseInt(hex.slice(shift, shift + 2), 16) / 255
    const linear = value => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    const [r, g, b] = [0, 2, 4].map(shift => linear(channel(shift)))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.5
  },

  // the solid mix of a translucent top over a base: the tinted
  // bubble background as one opaque hex
  mix: function (top, base, ratio) {
    const channels = value =>
      [0, 2, 4].map(shift => parseInt(value.replace('#', '').slice(shift, shift + 2), 16))
    const blend = (t, b) =>
      Math.round(t * ratio + b * (1 - ratio))
        .toString(16)
        .padStart(2, '0')
    const [tr, tg, tb] = channels(top)
    const [br, bg, bb] = channels(base)
    return `#${blend(tr, br)}${blend(tg, bg)}${blend(tb, bb)}`
  },
}
