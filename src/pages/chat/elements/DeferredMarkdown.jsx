/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: Lazy markdown: only the viewport-entering text parses, the rest stays flat.
 */
import * as React from 'react'
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'

import { MarkdownView } from '../components'

function DeferredMarkdownBase(props) {
  // the chat opens at the bottom: the tail renders markdown at once,
  // everything above waits for the viewport
  const [visible, setVisible] = React.useState(props.immediate === true)
  const ref = React.useRef(null)

  React.useEffect(() => {
    if (visible || ref.current === null) return
    // one shot: once seen, the markdown stays — scrolling away does
    // not downgrade the message back to the flat text; the scroll
    // itself is the follow mode's business
    const observer = new IntersectionObserver(
      entries => {
        if (!entries.some(entry => entry.isIntersecting)) return
        setVisible(true)
      },
      // the chat history scroller; the key is per-chat, the prefix
      // matches the one mounted area
      { root: document.querySelector('[data-scroll-key^="chat.history"]'), rootMargin: '200px' }
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [visible])

  // the webview leaves late-mounted code blocks without a working
  // scroll state until a geometry change: the 1px width cycle replays
  // the relayout a window resize forces
  React.useEffect(() => {
    if (!visible || ref.current === null) return
    if (!ref.current.querySelector('pre')) return
    ref.current.style.width = 'calc(100% + 1px)'
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        ref.current.style.width = ''
      })
    )
  }, [visible])

  return (
    <Box ref={ref} sx={{ minWidth: 0 }}>
      {visible ? (
        <MarkdownView
          text={props.text}
          fontSize={props.fontSize}
          chatId={props.chatId}
          messageId={props.messageId}
        />
      ) : (
        <Typography
          variant={'body2'}
          color={'text.primary'}
          sx={{ whiteSpace: 'pre-wrap', fontSize: props.fontSize, lineHeight: 1.5 }}
        >
          {props.text}
        </Typography>
      )}
    </Box>
  )
}

DeferredMarkdownBase.propTypes = {
  // the markdown text of the answer or the translation
  text: PropTypes.string.isRequired,
  // the message text size in px
  fontSize: PropTypes.number.isRequired,
  // render markdown without waiting for the viewport — the visible tail
  immediate: PropTypes.bool,
  // the chat and message ids: transit to the markdown for the code block apply
  chatId: PropTypes.number,
  messageId: PropTypes.number,
}

// the memo: the finished messages skip the stream ticks — only the
// growing one re-renders
export const DeferredMarkdown = React.memo(DeferredMarkdownBase)
