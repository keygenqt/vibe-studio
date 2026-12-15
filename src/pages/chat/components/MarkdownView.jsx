/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The markdown view: the model answer with code highlighting and safe links.
 */
import * as React from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash'
import batch from 'react-syntax-highlighter/dist/esm/languages/prism/batch'
import c from 'react-syntax-highlighter/dist/esm/languages/prism/c'
import cpp from 'react-syntax-highlighter/dist/esm/languages/prism/cpp'
import csharp from 'react-syntax-highlighter/dist/esm/languages/prism/csharp'
import css from 'react-syntax-highlighter/dist/esm/languages/prism/css'
import dart from 'react-syntax-highlighter/dist/esm/languages/prism/dart'
import diff from 'react-syntax-highlighter/dist/esm/languages/prism/diff'
import docker from 'react-syntax-highlighter/dist/esm/languages/prism/docker'
import elixir from 'react-syntax-highlighter/dist/esm/languages/prism/elixir'
import erlang from 'react-syntax-highlighter/dist/esm/languages/prism/erlang'
import go from 'react-syntax-highlighter/dist/esm/languages/prism/go'
import haskell from 'react-syntax-highlighter/dist/esm/languages/prism/haskell'
import java from 'react-syntax-highlighter/dist/esm/languages/prism/java'
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript'
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json'
import jsx from 'react-syntax-highlighter/dist/esm/languages/prism/jsx'
import kotlin from 'react-syntax-highlighter/dist/esm/languages/prism/kotlin'
import markdown from 'react-syntax-highlighter/dist/esm/languages/prism/markdown'
import markup from 'react-syntax-highlighter/dist/esm/languages/prism/markup'
import php from 'react-syntax-highlighter/dist/esm/languages/prism/php'
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python'
import ruby from 'react-syntax-highlighter/dist/esm/languages/prism/ruby'
import rust from 'react-syntax-highlighter/dist/esm/languages/prism/rust'
import sql from 'react-syntax-highlighter/dist/esm/languages/prism/sql'
import swift from 'react-syntax-highlighter/dist/esm/languages/prism/swift'
import toml from 'react-syntax-highlighter/dist/esm/languages/prism/toml'
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx'
import typescript from 'react-syntax-highlighter/dist/esm/languages/prism/typescript'
import yaml from 'react-syntax-highlighter/dist/esm/languages/prism/yaml'
import zig from 'react-syntax-highlighter/dist/esm/languages/prism/zig'
import { Box, Divider, IconButton, Stack, Typography } from '@mui/material'
import { useTheme, alpha } from '@mui/material/styles'
import ContentCopy from '@mui/icons-material/ContentCopy'
import FindReplace from '@mui/icons-material/FindReplace'
import NoteAdd from '@mui/icons-material/NoteAdd'
import SaveAlt from '@mui/icons-material/SaveAlt'
import OpenInNew from '@mui/icons-material/OpenInNew'
import Launch from '@mui/icons-material/Launch'
import VerticalAlignTop from '@mui/icons-material/VerticalAlignTop'

import { ChatMethod, UiMethod } from '../../../core'
import { AppMethod, useInfo } from '../../../core/app'
import { glideTop } from '../../../init'
import { CODE_COPY_MS } from '../../../constants'
import { AppUtils } from '../../../utils'

import { LangIcon } from './LangIcon'

// the highlight registry: a language outside it falls back to the
// plain code — the fallback works for the stream with a partial
// fence info (`jav`), not only for unknown languages
SyntaxHighlighter.registerLanguage('bash', bash)
SyntaxHighlighter.registerLanguage('batch', batch)
SyntaxHighlighter.registerLanguage('c', c)
SyntaxHighlighter.registerLanguage('cpp', cpp)
SyntaxHighlighter.registerLanguage('csharp', csharp)
SyntaxHighlighter.registerLanguage('css', css)
SyntaxHighlighter.registerLanguage('dart', dart)
SyntaxHighlighter.registerLanguage('diff', diff)
SyntaxHighlighter.registerLanguage('dockerfile', docker)
SyntaxHighlighter.registerLanguage('elixir', elixir)
SyntaxHighlighter.registerLanguage('erlang', erlang)
SyntaxHighlighter.registerLanguage('go', go)
SyntaxHighlighter.registerLanguage('haskell', haskell)
SyntaxHighlighter.registerLanguage('html', markup)
SyntaxHighlighter.registerLanguage('java', java)
SyntaxHighlighter.registerLanguage('javascript', javascript)
SyntaxHighlighter.registerLanguage('json', json)
SyntaxHighlighter.registerLanguage('jsx', jsx)
SyntaxHighlighter.registerLanguage('kotlin', kotlin)
SyntaxHighlighter.registerLanguage('markdown', markdown)
SyntaxHighlighter.registerLanguage('php', php)
SyntaxHighlighter.registerLanguage('python', python)
SyntaxHighlighter.registerLanguage('ruby', ruby)
SyntaxHighlighter.registerLanguage('rust', rust)
SyntaxHighlighter.registerLanguage('sql', sql)
SyntaxHighlighter.registerLanguage('swift', swift)
SyntaxHighlighter.registerLanguage('toml', toml)
SyntaxHighlighter.registerLanguage('tsx', tsx)
SyntaxHighlighter.registerLanguage('typescript', typescript)
SyntaxHighlighter.registerLanguage('xml', markup)
SyntaxHighlighter.registerLanguage('yaml', yaml)
SyntaxHighlighter.registerLanguage('zig', zig)

// the lookup guard of the registry: the prism aliases resolve inside
// the grammars themselves — the set only keeps the check local
const REGISTERED = new Set([
  'bash',
  'sh',
  'shell',
  'batch',
  'bat',
  'cmd',
  'c',
  'cpp',
  'c++',
  'csharp',
  'cs',
  'css',
  'dart',
  'diff',
  'dockerfile',
  'docker',
  'elixir',
  'ex',
  'exs',
  'erlang',
  'erl',
  'go',
  'haskell',
  'hs',
  'html',
  'xml',
  'svg',
  'java',
  'javascript',
  'js',
  'jsx',
  'json',
  'kotlin',
  'kt',
  'markdown',
  'md',
  'php',
  'python',
  'py',
  'ruby',
  'rb',
  'rust',
  'rs',
  'sql',
  'swift',
  'toml',
  'typescript',
  'ts',
  'tsx',
  'yaml',
  'yml',
  'zig',
])

// the download button of the block headers: the snippet lands in
// the user's Downloads — the green accent marks the fresh save
function DownloadButtonBase(props) {
  const { t } = useTranslation()
  const [saved, setSaved] = React.useState(false)
  const timer = React.useRef(null)
  React.useEffect(() => () => timer.current && clearTimeout(timer.current), [])

  // the failure lands in the toast: a missing Downloads is a real case
  const onClickDownload = () => {
    if (saved) return
    AppMethod.downloadText(props.language, props.code)
      .then(path => {
        setSaved(true)
        UiMethod.showSuccessMessage(t('chat.t_saved_file', { path }))
        timer.current = setTimeout(() => setSaved(false), 2000)
      })
      .catch(err => UiMethod.showErrorMessage(String(err)))
  }

  return (
    <IconButton size={'small'} onClick={onClickDownload}>
      <SaveAlt sx={{ fontSize: 14, color: saved ? 'success.main' : 'text.secondary' }} />
    </IconButton>
  )
}

DownloadButtonBase.propTypes = {
  // the fence language: it becomes the file extension
  language: PropTypes.string.isRequired,
  code: PropTypes.string.isRequired,
}

// the memo: the finished blocks skip the stream ticks — only the
// growing one re-renders
const DownloadButton = React.memo(DownloadButtonBase)

// the IDE open button of the block headers: the raw path and the
// code go to Rust — the resolve and the IDE choice live there, the
// failure surfaces in the toast
function OpenIdeButtonBase(props) {
  const onClick = () => {
    AppMethod.openIde(props.path, props.code).catch(err => UiMethod.showErrorMessage(String(err)))
  }
  return (
    <IconButton size={'small'} onClick={onClick}>
      <Launch sx={{ fontSize: 14, color: 'text.secondary' }} />
    </IconButton>
  )
}

OpenIdeButtonBase.propTypes = {
  // the model-declared path of the fence
  path: PropTypes.string.isRequired,
  code: PropTypes.string.isRequired,
}

// the memo: the path and the code are frozen in the text
const OpenIdeButton = React.memo(OpenIdeButtonBase)

// the apply button of a meta block: an icon button beside the other
// header actions — the icon by the feature type; the click writes on
// the Rust side — the success paints like the copy (the green icon,
// the grayed figures through the registry), the failure the snackbar
function ApplyButtonBase(props) {
  const { t } = useTranslation()
  const [busy, setBusy] = React.useState(false)
  const [done, setDone] = React.useState(false)
  const timer = React.useRef(null)
  React.useEffect(() => () => timer.current && clearTimeout(timer.current), [])
  const feature = props.meta?.features?.[0]
  // no meta, no ids — no button: the translation view stays clean
  if (!feature || props.chatId == null || props.messageId == null) return null
  const isCreate = feature.type === 'create'
  const onClick = () => {
    if (busy) return
    setBusy(true)
    ChatMethod.emitMetaAction(
      props.chatId,
      props.messageId,
      props.meta.codeId,
      isCreate ? 'create' : 'replace'
    )
      .then(() => {
        // the copy-like response: no toast, the green icon for 2 s
        setDone(true)
        timer.current = setTimeout(() => setDone(false), 2000)
        flashFigure(props.chatId, props.messageId, props.meta.codeId)
        // the replace grays the old block's figure as well
        if (feature.oldId != null) {
          flashFigure(props.chatId, props.messageId, feature.oldId)
        }
      })
      .catch(err => UiMethod.showErrorMessage(t(String(err))))
      .finally(() => setBusy(false))
  }
  return (
    <>
      <IconButton size={'small'} disabled={busy} onClick={onClick}>
        {isCreate ? (
          <NoteAdd sx={{ fontSize: 14, color: done ? 'success.main' : 'text.secondary' }} />
        ) : (
          <FindReplace sx={{ fontSize: 14, color: done ? 'success.main' : 'text.secondary' }} />
        )}
      </IconButton>
      <Divider orientation={'vertical'} flexItem sx={{ alignSelf: 'center', height: 16 }} />
    </>
  )
}

ApplyButtonBase.propTypes = {
  // the meta of the fence: codeId and the single feature
  meta: PropTypes.object,
  // the ids for the command; undefined hides the button
  chatId: PropTypes.number,
  messageId: PropTypes.number,
}

// the memo: the meta is frozen in the text — the identity holds until
// the history reload
const ApplyButton = React.memo(ApplyButtonBase)

// the flash registry of one answer's blocks: the key is
// chatId:messageId:codeId — the replace apply grays the old block's
// figure through it; an unmounted block just skips the paint
const flashRegistry = new Map()

// the registry lookup of one block: any missing id keeps it out
const flashFigure = (chatId, messageId, codeId) => {
  if (chatId == null || messageId == null || codeId == null) return
  flashRegistry.get(`${chatId}:${messageId}:${codeId}`)?.()
}

// the shared flash of a block header: the icon paints the accent for
// 2 s, the figure grays its header for the window — the copy uses
// both, the apply paints the same gray through the registry
function useBlockFlash() {
  const [copied, setCopied] = React.useState(false)
  const [grayed, setGrayed] = React.useState(false)
  const timer = React.useRef(null)
  const grayTimer = React.useRef(null)
  React.useEffect(
    () => () => {
      timer.current && clearTimeout(timer.current)
      grayTimer.current && clearTimeout(grayTimer.current)
    },
    []
  )
  const flashGray = () => {
    setGrayed(true)
    if (grayTimer.current) clearTimeout(grayTimer.current)
    grayTimer.current = setTimeout(() => setGrayed(false), CODE_COPY_MS)
  }
  const flashCopy = () => {
    setCopied(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 2000)
    flashGray()
  }
  return { copied, grayed, flashCopy, flashGray }
}

// the registry subscription: the paint lives while the block renders,
// a meta-less block registers nothing
function useFlashRegistry(chatId, messageId, codeId, paint) {
  const paintRef = React.useRef(paint)
  paintRef.current = paint
  React.useEffect(() => {
    if (chatId == null || messageId == null || codeId == null) return
    const key = `${chatId}:${messageId}:${codeId}`
    const entry = () => paintRef.current()
    flashRegistry.set(key, entry)
    return () => {
      if (flashRegistry.get(key) === entry) flashRegistry.delete(key)
    }
  }, [chatId, messageId, codeId])
}

// the highlighted code block: the caption and the copy in the
// header, the prism colors over the theme mode
function CodeBlockBase(props) {
  const theme = useTheme()
  const ref = React.useRef(null)
  const { copied, grayed, flashCopy, flashGray } = useBlockFlash()
  useFlashRegistry(props.chatId, props.messageId, props.meta?.codeId, flashGray)

  // resolves silently: a failed copy just skips the accent paint
  const onClickCopy = () => {
    if (copied) return
    AppMethod.clipboardWriteText(props.code)
      .then(flashCopy)
      .catch(() => {})
  }

  return (
    <Box
      ref={ref}
      component={'figure'}
      data-copy-gray={grayed ? 'true' : undefined}
      sx={{
        my: 2,
        mx: 0,
        overflow: 'hidden',
        borderRadius: 2,
        border: '2px solid',
        borderColor: 'divider',
      }}
    >
      <Stack
        direction={'row'}
        justifyContent={'space-between'}
        alignItems={'center'}
        sx={{
          pl: 1.5,
          pr: 0.5,
          py: 0.25,
          borderBottom: '2px solid',
          borderColor: 'divider',
        }}
      >
        <LangIcon language={props.language} metaPath={props.metaPath} />
        <Typography
          variant={'caption'}
          noWrap
          color={'text.primary'}
          sx={{ minWidth: 40, flex: 1, fontWeight: props.metaPath ? undefined : 600 }}
        >
          {props.metaPath ?? AppUtils.languageFormat(props.language)}
        </Typography>
        <Stack direction={'row'} spacing={0.5} alignItems={'center'}>
          <IconButton size={'small'} onClick={() => glideTop(ref.current, 8)}>
            <VerticalAlignTop sx={{ fontSize: 14, color: 'text.secondary' }} />
          </IconButton>
          {props.language === 'html' && (
            <IconButton
              size={'small'}
              onClick={() =>
                AppMethod.openHtml(props.code).catch(err => UiMethod.showErrorMessage(String(err)))
              }
            >
              <OpenInNew sx={{ fontSize: 14, color: 'text.secondary' }} />
            </IconButton>
          )}
          <Divider orientation={'vertical'} flexItem sx={{ alignSelf: 'center', height: 16 }} />
          <ApplyButton meta={props.meta} chatId={props.chatId} messageId={props.messageId} />
          {props.openPath != null && <OpenIdeButton path={props.openPath} code={props.code} />}
          <DownloadButton language={props.language} code={props.code} />
          <IconButton size={'small'} onClick={onClickCopy}>
            <ContentCopy sx={{ fontSize: 14, color: copied ? 'primary.main' : 'text.secondary' }} />
          </IconButton>
        </Stack>
      </Stack>
      <SyntaxHighlighter
        language={props.language}
        style={props.style}
        customStyle={{
          margin: 0,
          borderRadius: 0,
          fontSize: props.fontSize,
          lineHeight: 1.35,
          background: theme.palette.background.paper,
        }}
        codeTagProps={{ style: { lineHeight: 'inherit', fontSize: '0.9em' } }}
      >
        {props.code}
      </SyntaxHighlighter>
    </Box>
  )
}

CodeBlockBase.propTypes = {
  language: PropTypes.string.isRequired,
  code: PropTypes.string.isRequired,
  style: PropTypes.object.isRequired,
  fontSize: PropTypes.number.isRequired,
  // the meta of the fence; undefined = a plain block
  meta: PropTypes.object,
  // the model-declared path for the caption
  metaPath: PropTypes.string,
  // the raw path for the IDE open; undefined hides the button
  openPath: PropTypes.string,
  chatId: PropTypes.number,
  messageId: PropTypes.number,
}

// the memo: the finished blocks of a growing answer keep their
// highlight — only the open block repaints per tick
const CodeBlock = React.memo(CodeBlockBase)

// the plain block: the copy in the header, the raw text without
// highlighting — a language outside the registry or no language at
// all keeps the framed look of a code block
function PlainCodeBlockBase(props) {
  const ref = React.useRef(null)
  const { copied, grayed, flashCopy, flashGray } = useBlockFlash()
  useFlashRegistry(props.chatId, props.messageId, props.meta?.codeId, flashGray)

  // resolves silently: a failed copy just skips the accent paint
  const onClickCopy = () => {
    if (copied) return
    AppMethod.clipboardWriteText(props.code)
      .then(flashCopy)
      .catch(() => {})
  }

  return (
    <Box
      ref={ref}
      component={'figure'}
      data-copy-gray={grayed ? 'true' : undefined}
      sx={{
        my: 2,
        mx: 0,
        overflow: 'hidden',
        borderRadius: 2,
        border: '2px solid',
        borderColor: 'divider',
      }}
    >
      <Stack
        direction={'row'}
        justifyContent={'space-between'}
        alignItems={'center'}
        sx={{
          pl: 1.5,
          pr: 0.5,
          py: 0.25,
          borderBottom: '2px solid',
          borderColor: 'divider',
        }}
      >
        {(props.metaPath ?? props.language) && (
          <>
            <LangIcon language={props.language} metaPath={props.metaPath} />
            <Typography
              variant={'caption'}
              noWrap
              color={'text.primary'}
              sx={{ minWidth: 40, flex: 1, fontWeight: props.metaPath ? undefined : 600 }}
            >
              {props.metaPath ?? AppUtils.languageFormat(props.language)}
            </Typography>
          </>
        )}
        <Stack direction={'row'} spacing={0.5} alignItems={'center'} sx={{ ml: 'auto' }}>
          <IconButton size={'small'} onClick={() => glideTop(ref.current, 8)}>
            <VerticalAlignTop sx={{ fontSize: 14, color: 'text.secondary' }} />
          </IconButton>
          <Divider orientation={'vertical'} flexItem sx={{ alignSelf: 'center', height: 16 }} />
          <ApplyButton meta={props.meta} chatId={props.chatId} messageId={props.messageId} />
          {props.openPath != null && <OpenIdeButton path={props.openPath} code={props.code} />}
          <DownloadButton language={props.language} code={props.code} />
          <IconButton size={'small'} onClick={onClickCopy}>
            <ContentCopy sx={{ fontSize: 14, color: copied ? 'primary.main' : 'text.secondary' }} />
          </IconButton>
        </Stack>
      </Stack>
      <Box
        component={'code'}
        sx={{
          display: 'block',
          px: 1.5,
          py: 1.25,
          overflowX: 'auto',
          whiteSpace: 'pre-wrap',
          fontSize: props.fontSize,
          lineHeight: 1.35,
          color: 'text.primary',
          backgroundColor: 'background.paper',
        }}
      >
        {props.code}
      </Box>
    </Box>
  )
}

PlainCodeBlockBase.propTypes = {
  // the fence info, empty when the model gave none
  language: PropTypes.string.isRequired,
  code: PropTypes.string.isRequired,
  fontSize: PropTypes.number.isRequired,
  // the meta of the fence; undefined = a plain block
  meta: PropTypes.object,
  // the model-declared path for the caption
  metaPath: PropTypes.string,
  // the raw path for the IDE open; undefined hides the button
  openPath: PropTypes.string,
  chatId: PropTypes.number,
  messageId: PropTypes.number,
}

// the memo: the finished blocks skip the stream ticks — only the
// growing one re-renders
const PlainCodeBlock = React.memo(PlainCodeBlockBase)

// the info string rides the hast `code` element: react-markdown drops
// the info tail from the className by default — the plugin copies the
// whole raw info into `data-info` and the pre handler parses it
function remarkInfo() {
  const visit = node => {
    if (!node || typeof node !== 'object') return
    if (node.type === 'code') {
      // the mdast splits the info: `lang` is the first word, `meta`
      // the tail — the header wants both, joined back
      const info = [node.lang, node.meta].filter(Boolean).join(' ')
      node.data = { ...node.data, hProperties: { 'data-info': info } }
    }
    for (const key of ['children']) {
      const child = node[key]
      if (Array.isArray(child)) child.forEach(visit)
    }
  }
  return tree => visit(tree)
}

// the quote-aware tokens of the info string: a quote swallows the
// spaces until its pair; no escapes, an unclosed quote runs to the end
function infoTokens(info) {
  const out = []
  const text = info ?? ''
  let index = 0
  while (index < text.length) {
    while (index < text.length && /\s/.test(text[index])) index += 1
    if (index >= text.length) break
    let end = text.length
    let quote = null
    for (let cursor = index; cursor < text.length; cursor += 1) {
      const ch = text[cursor]
      if (quote !== null) {
        if (ch === quote) quote = null
      } else if (ch === '"' || ch === "'") {
        quote = ch
      } else if (/\s/.test(ch)) {
        end = cursor
        break
      }
    }
    out.push(text.slice(index, end))
    index = end
  }
  return out
}

// the parsed info string of one fence: the first word is the
// language, the rest are the KV tokens — the path shows in the
// caption, the meta carries the button
function parseInfo(info) {
  const tokens = infoTokens(info)
  // the first token is the language only when it is not a KV pair —
  // the model may omit the language altogether
  const lang = tokens.length > 0 && !tokens[0].includes('=') ? tokens[0] : ''
  const kv = {}
  tokens.slice(1).forEach(token => {
    const eq = token.indexOf('=')
    if (eq > 0) kv[token.slice(0, eq)] = token.slice(eq + 1)
  })
  const unquote = value => {
    const quoted =
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    return quoted ? value.slice(1, -1) : value
  }
  let meta = null
  try {
    meta = kv.meta ? JSON.parse(unquote(kv.meta)) : null
  } catch {
    meta = null
  }
  return { lang, path: kv.path ? unquote(kv.path) : null, meta }
}

// the csv block: the same header as the code blocks, the rows as a
// table — the first row paints as the header
function CsvBlockBase(props) {
  const ref = React.useRef(null)
  const { copied, grayed, flashCopy, flashGray } = useBlockFlash()
  useFlashRegistry(props.chatId, props.messageId, props.meta?.codeId, flashGray)

  // resolves silently: a failed copy just skips the accent paint
  const onClickCopy = () => {
    if (copied) return
    AppMethod.clipboardWriteText(props.code)
      .then(flashCopy)
      .catch(() => {})
  }

  return (
    <Box
      ref={ref}
      component={'figure'}
      data-copy-gray={grayed ? 'true' : undefined}
      sx={{
        my: 2,
        mx: 0,
        overflow: 'hidden',
        borderRadius: 2,
        border: '2px solid',
        borderColor: 'divider',
      }}
    >
      <Stack
        direction={'row'}
        justifyContent={'space-between'}
        alignItems={'center'}
        sx={{
          pl: 1.5,
          pr: 0.5,
          py: 0.25,
          borderBottom: '2px solid',
          borderColor: 'divider',
        }}
      >
        <LangIcon language={props.language} metaPath={props.metaPath} />
        <Typography
          variant={'caption'}
          noWrap
          color={'text.primary'}
          sx={{ minWidth: 40, flex: 1, fontWeight: props.metaPath ? undefined : 600 }}
        >
          {props.metaPath ?? AppUtils.languageFormat(props.language)}
        </Typography>
        <Stack direction={'row'} spacing={0.5} alignItems={'center'}>
          <IconButton size={'small'} onClick={() => glideTop(ref.current, 8)}>
            <VerticalAlignTop sx={{ fontSize: 14, color: 'text.secondary' }} />
          </IconButton>
          <Divider orientation={'vertical'} flexItem sx={{ alignSelf: 'center', height: 16 }} />
          <ApplyButton meta={props.meta} chatId={props.chatId} messageId={props.messageId} />
          {props.openPath != null && <OpenIdeButton path={props.openPath} code={props.code} />}
          <DownloadButton language={props.language} code={props.code} />
          <IconButton size={'small'} onClick={onClickCopy}>
            <ContentCopy sx={{ fontSize: 14, color: copied ? 'primary.main' : 'text.secondary' }} />
          </IconButton>
        </Stack>
      </Stack>
      {/* the wide table scrolls inside the frame, like the markdown one */}
      <Box sx={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              {props.rows[0].map((cell, index) => (
                <th key={index}>{cell}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {props.rows.slice(1).map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Box>
    </Box>
  )
}

CsvBlockBase.propTypes = {
  language: PropTypes.string.isRequired,
  // the raw csv: the copy button sends it as is
  code: PropTypes.string.isRequired,
  rows: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.string)).isRequired,
  // the meta of the fence; undefined = a plain block
  meta: PropTypes.object,
  // the model-declared path for the caption
  metaPath: PropTypes.string,
  // the raw path for the IDE open; undefined hides the button
  openPath: PropTypes.string,
  chatId: PropTypes.number,
  messageId: PropTypes.number,
}

// the memo: the finished blocks skip the stream ticks — only the
// growing one re-renders
const CsvBlock = React.memo(CsvBlockBase)

function MarkdownViewBase(props) {
  const theme = useTheme()
  const syntaxStyle = theme.palette.mode === 'dark' ? oneDark : oneLight
  // the home folder: the code block captions fold it into `~`
  const { home } = useInfo()

  // the components map is stable per theme and font size — it must
  // not be rebuilt on every stream chunk
  const components = React.useMemo(
    () => ({
      // the shell never navigates itself: an external link goes to
      // the browser through core, everything else is ignored
      a({ node, href, children, ...rest }) {
        return (
          <Box
            component={'a'}
            href={href}
            onClick={event => {
              event.preventDefault()
              if (href && /^https?:\/\//.test(href)) {
                AppMethod.openUrl(href).catch(console.error)
              }
            }}
            sx={{ color: 'primary.main' }}
            {...rest}
          >
            {children}
          </Box>
        )
      },
      // the scroll shell: the real table stretches to the full width
      // and scrolls inside the frame when wider
      table({ node, children, ...rest }) {
        return (
          <Box
            sx={{
              my: 2,
              overflowX: 'auto',
              borderRadius: 2,
              border: '2px solid',
              borderColor: 'divider',
            }}
          >
            <table {...rest}>{children}</table>
          </Box>
        )
      },
      // the inline code stays plain: the fenced blocks live in `pre`
      code({ node, children, className, ...rest }) {
        return (
          <code {...rest} className={className}>
            {children}
          </code>
        )
      },
      // the fenced block: a registered language paints through the
      // highlighter, everything else keeps the raw text in the framed
      // plain block — the fallback covers the stream with a partial
      // fence info (`jav`), not only the unknown languages
      pre({ children }) {
        const child = React.Children.toArray(children).find(React.isValidElement)
        // the raw info string rides data-info (the plugin above); the
        // className keeps only the language-* token
        const info = React.isValidElement(child)
          ? String(child.props['data-info'] ?? child.props.className ?? '')
          : ''
        const parsed = parseInfo(info)
        const lang = parsed.lang
        const match = lang ? { 1: lang } : null
        const code = React.Children.toArray(React.isValidElement(child) ? child.props.children : [])
          .join('')
          .replace(/\n$/, '')
        // the csv data paints as a table: the ragged or single-column
        // data keeps the plain block
        if (match && match[1] === 'csv') {
          const rows = AppUtils.csvRows(code)
          if (rows)
            return (
              <CsvBlock
                language={match[1]}
                code={code}
                rows={rows}
                meta={parsed.meta}
                {...metaProps(props, parsed, home)}
              />
            )
          return (
            <PlainCodeBlock
              language={match[1]}
              code={code}
              fontSize={props.fontSize}
              meta={parsed.meta}
              {...metaProps(props, parsed, home)}
            />
          )
        }
        if (match && REGISTERED.has(match[1])) {
          return (
            <CodeBlock
              language={match[1]}
              code={code}
              style={syntaxStyle}
              fontSize={props.fontSize}
              meta={parsed.meta}
              {...metaProps(props, parsed, home)}
            />
          )
        }
        // no language or an unregistered one: the caption shows the
        // fence info when the model gave it
        return (
          <PlainCodeBlock
            language={lang}
            code={code}
            fontSize={props.fontSize}
            meta={parsed.meta}
            {...metaProps(props, parsed, home)}
          />
        )
      },
    }),
    [props.fontSize, syntaxStyle, home]
  )

  return (
    <Box
      sx={{
        fontSize: props.fontSize,
        minWidth: 0,
        color: 'text.primary',
        // the thin body reads on the dark only, the light theme
        // keeps the regular weight
        lineHeight: 1.5,
        '& > *:first-child': { marginTop: 0 },
        '& > *:last-child': { marginBottom: 0 },
        '& p': { my: 1.5 },
        '& h1, & h2, & h3, & h4, & h5, & h6': {
          my: 1.5,
          fontWeight: 600,
          color: 'text.primary',
        },
        '& ul, & ol': { my: 1, pl: 3 },
        '& li': { my: 0.5 },
        '& li::marker': { color: 'text.secondary' },
        '& blockquote': theme => ({
          my: 2,
          ml: 0,
          pl: 1.5,
          py: 0.5,
          width: 1,
          borderLeft: '3px solid',
          borderColor: 'primary.main',
          backgroundColor: alpha(theme.palette.primary.main, 0.06),
          color: 'text.primary',
          boxSizing: 'border-box',
        }),
        '& hr': { my: 2, borderColor: 'divider' },
        // the code block headers alternate the tint: the code blocks
        // are the only `figure`s, so nth-of-type counts them alone
        '& figure > div:first-of-type': theme => ({
          backgroundColor: alpha(theme.palette.primary.main, 0.08),
          transition: theme.transitions.create('background-color', {
            duration: theme.transitions.duration.short,
          }),
        }),
        '& figure:nth-of-type(even) > div:first-of-type': theme => ({
          backgroundColor: alpha(theme.palette.secondary.main, 0.08),
        }),
        // the copied block grays its header to the border color for
        // the window: the attribute selector beats both tints
        '& figure[data-copy-gray] > div:first-of-type': {
          backgroundColor: 'transparent',
        },
        '& img': { maxWidth: 1, borderRadius: 2 },
        // the framed table: a rounded outer border and only the inner
        // separators — the article tables of the site
        '& table': {
          width: 1,
          textAlign: 'center',
          borderCollapse: 'separate',
          borderSpacing: 0,
          '& th, & td': {
            px: 1.5,
            py: 0.75,
            borderRight: '1px solid',
            borderColor: 'divider',
          },
          '& th:last-child, & td:last-child': {
            borderRight: 'none',
          },
          '& td': {
            px: 1.5,
            py: 0.75,
            borderBottom: '1px solid',
            borderColor: 'divider',
            backgroundColor: 'background.paper',
          },
          '& th': {
            fontWeight: 600,
            borderBottom: '2px solid',
            borderColor: 'divider',
            backgroundColor: theme => alpha(theme.palette.warning.main, 0.08),
          },
          '& tr:last-child td': {
            borderBottom: 'none',
          },
        },
        '& p > code, & li > code': theme => ({
          px: 0.5,
          borderRadius: 1,
          fontSize: '0.9em',
          color: 'primary.main',
          backgroundColor: alpha(theme.palette.primary.main, 0.08),
        }),
      }}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkInfo]} components={components}>
        {props.text}
      </ReactMarkdown>
    </Box>
  )
}

// the transit props of the apply and the IDE open: undefined in
// the translation view
const metaProps = (props, parsed, home) => ({
  chatId: props.chatId,
  messageId: props.messageId,
  metaPath: AppUtils.pathFormat(parsed.path, home),
  openPath: parsed.path ?? undefined,
})

MarkdownViewBase.propTypes = {
  // the markdown text of the answer or the translation
  text: PropTypes.string.isRequired,
  // the message text size in px
  fontSize: PropTypes.number.isRequired,
  // the ids for the code block apply; undefined = no buttons
  chatId: PropTypes.number,
  messageId: PropTypes.number,
}

// the memo: the whole markdown pipeline (parse + highlight) runs only
// where the text changed — the stream repaints its bubble alone
export const MarkdownView = React.memo(MarkdownViewBase)
