/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The message bubble shell: frame, caption header, collapse clamp and copy accent.
 */
import * as React from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { Box, IconButton, Stack, Typography } from '@mui/material'
import UnfoldLess from '@mui/icons-material/UnfoldLess'
import UnfoldMore from '@mui/icons-material/UnfoldMore'
import ContentCopy from '@mui/icons-material/ContentCopy'
import SaveAlt from '@mui/icons-material/SaveAlt'

import { CHAT_COLLAPSE_HEIGHT } from '../../../constants'
import { UiMethod } from '../../../core'

import { MessageActions } from './MessageActions'

export function MessageBubble(props) {
  const { t } = useTranslation()
  const [copied, setCopied] = React.useState(false)
  const [saved, setSaved] = React.useState(false)
  const timer = React.useRef(null)
  const savedTimer = React.useRef(null)
  React.useEffect(
    () => () => {
      timer.current && clearTimeout(timer.current)
      savedTimer.current && clearTimeout(savedTimer.current)
    },
    []
  )

  // the copy handler resolves `true` on success — the button paints
  // accent for 2 s
  const onClickCopy = () => {
    if (copied) return
    props.onCopy().then(result => {
      if (result !== true) return
      setCopied(true)
      timer.current = setTimeout(() => setCopied(false), 2000)
    })
  }

  // the download mirrors the copy: resolves with the saved path —
  // the button paints accent for 2 s; the failure lands in the toast
  const onClickDownload = () => {
    if (saved) return
    props.onDownload().then(path => {
      if (typeof path !== 'string') return
      setSaved(true)
      UiMethod.showSuccessMessage(t('chat.t_saved_file', { path }))
      savedTimer.current = setTimeout(() => setSaved(false), 2000)
    })
  }

  // the tone serves the border and the clamp gradient
  const colorOf = theme => (typeof props.tone === 'function' ? props.tone(theme) : props.tone)

  // the download button leads the primary row when the view gave a handler
  const primary = [...(props.primary ?? [])]
  if (props.onDownload) {
    primary.unshift({
      key: 'download',
      Icon: SaveAlt,
      size: 14,
      onClick: onClickDownload,
      active: saved,
    })
  }
  // the copy sits right after the download
  if (props.onCopy) {
    primary.splice(props.onDownload ? 1 : 0, 0, {
      key: 'copy',
      Icon: ContentCopy,
      size: 14,
      onClick: onClickCopy,
      active: copied,
    })
  }

  return (
    <Stack spacing={1} data-bubble>
      <Box
        sx={theme => ({
          paddingX: 1.5,
          paddingTop: 1,
          paddingBottom: 1.5,
          borderRadius: 2,
          backgroundColor: 'transparent',
          border: '3px solid',
          borderColor: colorOf(theme),
        })}
      >
        <Stack
          direction={'row'}
          spacing={1}
          alignItems={'center'}
          justifyContent={'space-between'}
          sx={{ pb: 1 }}
        >
          <Stack direction={'row'} alignItems={'center'}>
            {props.onToggleCollapse && (
              <IconButton
                size={'small'}
                onClick={props.onToggleCollapse}
                sx={{ position: 'relative', left: '-4px' }}
              >
                {props.collapsed ? (
                  <UnfoldMore sx={{ fontSize: 17, color: 'text.secondary' }} />
                ) : (
                  <UnfoldLess sx={{ fontSize: 17, color: 'text.secondary' }} />
                )}
              </IconButton>
            )}
            <Typography
              variant={'caption'}
              noWrap
              color={props.captionColor ?? 'text.secondary'}
              sx={{ minWidth: 0, paddingY: '4px' }}
            >
              {props.caption}
            </Typography>
          </Stack>
          <MessageActions primary={primary} toggles={props.toggles} />
        </Stack>
        <Box
          onClick={props.collapsed ? props.onToggleCollapse : undefined}
          sx={theme =>
            props.collapsed
              ? {
                  maxHeight: CHAT_COLLAPSE_HEIGHT,
                  overflow: 'hidden',
                  cursor: 'pointer',
                  position: 'relative',
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    inset: 0,
                    pointerEvents: 'none',
                    background: `linear-gradient(0deg, ${theme.palette.background.paper} 0%, rgba(0, 0, 0, 0) 100%)`,
                  },
                }
              : undefined
          }
        >
          {props.children}
        </Box>
      </Box>
    </Stack>
  )
}

MessageBubble.propTypes = {
  // the bubble fill and the clamp gradient: a token or a theme function
  tone: PropTypes.oneOfType([PropTypes.string, PropTypes.func]).isRequired,
  caption: PropTypes.string.isRequired,
  captionColor: PropTypes.string,
  // the collapse clamp flag
  collapsed: PropTypes.bool,
  // undefined hides the collapse button and the clamp click
  onToggleCollapse: PropTypes.func,
  // the copy logic of the view: resolves `true` on success
  onCopy: PropTypes.func,
  // saves the shown view in Downloads; resolves with the written path
  onDownload: PropTypes.func,
  // the action rows: primary before the divider, toggles after
  primary: PropTypes.arrayOf(PropTypes.object),
  toggles: PropTypes.arrayOf(PropTypes.object),
  children: PropTypes.node,
}
