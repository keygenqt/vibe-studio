/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['misc']
 * INFO: The tag scanner: group slices and coverage check.
 */

// Usage:
//   node context/context.js                the whole tree, tags and INFO per line
//   node context/context.js --groups a,b   the slice of the groups together with global
//   node context/context.js --check        fail on coverage, tag and INFO problems

import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

// The fixed catalog (agents/context.md): Groups are the cross-layer
// blocks, Spec are the special groups. A new group is a maintainer's
// deliberate step — one commit here and into agents/context.md.
const GROUPS = ['app', 'chat', 'groups_chat', 'prompts', 'providers', 'settings', 'workspace']
const SPEC = ['global', 'misc']
const CATALOG = [...GROUPS, ...SPEC]
// every slice carries the global files with it
const GLOBAL = 'global'
// INFO phrases are one capped line
const INFO_LIMIT = 50

// Languages allowed to carry tags in the file header; extend here if needed.
const IN_FILE_LANGS = new Set(['.js', '.jsx', '.rs'])
const HEADER_LINES = 10
const JSON_PATH = join(ROOT, 'context', 'context.json')

// The in-file header: TAGS and INFO live in the SPDX block of js/jsx/rs.
function fileHeader(file) {
  if (!IN_FILE_LANGS.has(file.slice(file.lastIndexOf('.')))) return null
  const head = readFileSync(join(ROOT, file), 'utf8').split('\n', HEADER_LINES)
  const tags = head.find(l => /TAGS:\s*\[/.test(l))
  const info = head.find(l => /INFO:\s*\S/.test(l))
  return {
    tags: tags ? [...tags.matchAll(/'([^']*)'/g)].map(m => m[1]).filter(Boolean) : null,
    info: info ? info.match(/INFO:\s*(.+)$/)[1].trim() : null,
    spdx: head.some(l => /SPDX-License-Identifier/.test(l)),
  }
}

// A json key carrying `*` is a glob: `*` matches within one path
// segment; an exact key wins over a glob.
function compileGlobs(json) {
  return Object.keys(json)
    .filter(key => key.includes('*'))
    .map(key => [
      key,
      new RegExp(
        `^${key
          .split('*')
          .map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
          .join('[^/]*')}$`
      ),
    ])
}

// The json entry of a file: the exact key or the first matching glob.
function jsonEntry(json, globs, file) {
  if (Object.hasOwn(json, file)) return json[file]
  const hit = globs.find(([, regex]) => regex.test(file))
  return hit ? json[hit[0]] : null
}

// One pass over the repository: tags, INFO and problems per file.
function collect() {
  const files = execSync('git ls-files --cached --others --exclude-standard', {
    cwd: ROOT,
    encoding: 'utf8',
  })
    .split('\n')
    .filter(Boolean)
    .filter(f => existsSync(join(ROOT, f)))
  const json = JSON.parse(readFileSync(JSON_PATH, 'utf8'))
  const globs = compileGlobs(json)
  const index = new Map()
  const info = new Map()
  const problems = []
  for (const file of files) {
    const header = fileHeader(file)
    const entry = jsonEntry(json, globs, file)
    if (entry && header?.tags) {
      problems.push(`conflict: ${file} is tagged in the json and in the file header`)
      index.set(file, entry.tags)
    } else {
      index.set(file, entry?.tags ?? header?.tags ?? null)
    }
    const phrase = header?.info ?? entry?.info ?? null
    if (phrase) {
      if (phrase.length > INFO_LIMIT) {
        problems.push(`error: ${file} INFO is longer than ${INFO_LIMIT} characters`)
      }
      info.set(file, phrase)
    }
    if (header?.tags && !header.spdx) {
      problems.push(`error: ${file} has TAGS but no SPDX-License-Identifier in the header`)
    }
    const unknown = (entry?.tags ?? header?.tags ?? []).filter(tag => !CATALOG.includes(tag))
    if (unknown.length) {
      problems.push(`error: ${file} has unknown tags: ${unknown.join(', ')}`)
    }
  }
  for (const [key, regex] of globs) {
    if (!files.some(file => regex.test(file)))
      problems.push(`error: the json entry has no file: ${key}`)
  }
  for (const file of Object.keys(json)) {
    if (!file.includes('*') && !files.includes(file))
      problems.push(`error: the json entry has no file: ${file}`)
  }
  return { index, info, problems }
}

// Render the matched paths as a directory tree; every file line
// carries the INFO phrase.
function printTree(entries, info) {
  const tree = {}
  let dirs = 0
  let files = 0
  for (const [path] of entries) {
    const parts = path.split('/')
    let node = tree
    for (let i = 0; i < parts.length; i++) {
      if (i === parts.length - 1) {
        const infoLabel = info.get(path) ? ` — ${info.get(path)}` : ''
        ;(node[''] ??= []).push(`${parts[i]}${infoLabel}`)
        files++
      } else if (node[parts[i]]) {
        node = node[parts[i]]
      } else {
        node = node[parts[i]] ??= {}
        dirs++
      }
    }
  }
  const walk = (node, prefix) => {
    const dirs = Object.keys(node)
      .filter(k => k !== '')
      .sort()
    const files = (node[''] ?? []).sort()
    const lines = [...dirs.map(d => [d, false]), ...files.map(f => [f, true])]
    lines.forEach(([name, isFile], i) => {
      const last = i === lines.length - 1
      process.stdout.write(`${prefix}${last ? '└── ' : '├── '}${name}\n`)
      if (!isFile) walk(node[name], `${prefix}${last ? '    ' : '│   '}`)
    })
  }
  walk(tree, '')
  console.log(`\n${dirs} directories, ${files} files`)
}

const [command, ...args] = process.argv.slice(2)
const { index, info, problems } = collect()

if (command === '--check') {
  const untagged = [...index.entries()].filter(([, tags]) => !tags?.length).map(([f]) => f)
  for (const p of problems) console.log(p)
  for (const f of untagged) console.log(`untagged: ${f}`)
  if (untagged.length || problems.length) process.exit(1)
  console.log('OK')
} else if (command === '--groups') {
  const names = args
    .join(',')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
  if (!names.length) {
    console.log('usage: node context/context.js --groups app,chat')
    process.exit(1)
  }
  const unknown = names.filter(name => !CATALOG.includes(name))
  if (unknown.length) {
    console.log(
      `error: unknown groups: ${unknown.join(', ')} — the catalog is ${CATALOG.join(', ')}`
    )
    process.exit(1)
  }
  const slice = new Set([...names, GLOBAL])
  const matched = [...index.entries()]
    .filter(([, tags]) => tags?.some(tag => slice.has(tag)))
    .sort(([a], [b]) => (a > b ? 1 : a < b ? -1 : 0))
  if (matched.length) printTree(matched, info)
  else console.log(`no files for groups: ${names.join(', ')}`)
} else if (!command) {
  const matched = [...index.entries()].sort(([a], [b]) => (a > b ? 1 : a < b ? -1 : 0))
  printTree(matched, info)
} else {
  console.log('usage: node context/context.js [--groups a,b | --check]')
}
