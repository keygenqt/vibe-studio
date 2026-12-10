/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The message bubble shell: frame, caption header, collapse clamp and the action slot.
 */
import PropTypes from 'prop-types'
import { Box, IconButton, Stack, Typography } from '@mui/material'
import UnfoldLess from '@mui/icons-material/UnfoldLess'
import UnfoldMore from '@mui/icons-material/UnfoldMore'

import { CHAT_COLLAPSE_HEIGHT } from '../../../constants'

export function MessageBubble(props) {
  // the tone serves the border and the clamp gradient
  const colorOf = theme => (typeof props.tone === 'function' ? props.tone(theme) : props.tone)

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
          {props.actions}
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
  // the assembled action bar: a MessageActions element from the view
  actions: PropTypes.element,
  children: PropTypes.node,
}
