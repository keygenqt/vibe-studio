/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The code block caption icon: the colored devicon by the path or the fence language.
 */
import PropTypes from 'prop-types'
import { Box } from '@mui/material'
import Code from '@mui/icons-material/Code'

import { AppData } from '../../../constants'

// the fence aliases beyond the devicon keys: the icon follows the
// devicon file names in AppData
const ALIASES = {
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  'c++': 'cpp',
  h: 'c',
  hpp: 'cpp',
  cc: 'cpp',
  cxx: 'cpp',
  cs: 'csharp',
  py: 'python',
  rb: 'ruby',
  rs: 'rust',
  kt: 'kotlin',
  kts: 'kotlin',
  ts: 'typescript',
  tsx: 'typescript',
  js: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  md: 'markdown',
  yml: 'yaml',
  hs: 'haskell',
  ex: 'elixir',
  exs: 'elixir',
  erl: 'erlang',
  golang: 'go',
  htm: 'html',
  dockerfile: 'docker',
  svg: 'xml',
}

// the resolve key: the metaPath extension wins, then the fence language
const resolveKey = (metaPath, language) => {
  if (metaPath) {
    const name = metaPath.split('/').pop()
    const dot = name.lastIndexOf('.')
    // the dot at the head is a hidden file, not an extension
    if (dot > 0) {
      const ext = name.slice(dot + 1).toLowerCase()
      const key = ALIASES[ext] ?? ext
      // the extension wins only with an icon: an unknown one falls
      // through to the fence language
      if (AppData.images.languages[key]) return key
    }
  }
  const lang = (language ?? '').toLowerCase()
  return ALIASES[lang] ?? lang
}

export function LangIcon(props) {
  const entry = AppData.images.languages[resolveKey(props.metaPath, props.language)]
  return (
    <Box
      component={'span'}
      sx={{
        // the fixed disc: the box is the badge, the AppData width is
        // the glyph width — wide logos fill the disc, tall ones center
        width: 18,
        height: 18,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        verticalAlign: 'middle',
        mr: 0.5,
        // the white disc: the dark logos stay visible on the dark theme
        backgroundColor: 'langIcon.main',
        borderRadius: '50%',
      }}
    >
      {entry ? (
        <Box
          component={'img'}
          src={entry.icon}
          alt={''}
          sx={{
            width: entry.width,
            objectFit: 'contain',
          }}
        />
      ) : (
        <Code sx={{ fontSize: 14, color: 'text.secondary' }} />
      )}
    </Box>
  )
}

LangIcon.propTypes = {
  // the fence language of the block; empty when the model gave none
  language: PropTypes.string.isRequired,
  // the model-declared path: its extension picks the icon first
  metaPath: PropTypes.string,
}
