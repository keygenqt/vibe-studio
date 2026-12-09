/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The model message bubble: one view at a time — answer, translation, summary, thinking.
 */
import * as React from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { Divider, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import DeleteOutline from '@mui/icons-material/DeleteOutline'
import Psychology from '@mui/icons-material/Psychology'
import AutoAwesome from '@mui/icons-material/AutoAwesome'
import Translate from '@mui/icons-material/Translate'
import Code from '@mui/icons-material/Code'

import { DeferredMarkdown } from './DeferredMarkdown'
import { MessageBubble } from '../components'
import { UiMethod } from '../../../core'
import { AppUtils } from '../../../utils'
import { useThinkingPreview } from '../hooks/useThinkingPreview'

export function ModelBubble(props) {
  const { t } = useTranslation()
  const theme = useTheme()
  const message = props.message
  const isCancelled = message.status === 'cancelled'
  const isError = message.status === 'error'
  // the growing answer paints only the thinking switch: the text is
  // not final, the artifacts are not generated
  const isProgress = message.status === 'progress'
  // the view toggles live only on a finished answer
  const isFinal = message.status === 'complete'
  // error and cancelled answers keep the text view: the failed or
  // stopped bubble ignores the stored artifact switch
  const showType = isCancelled || isError ? 'text' : message.showType
  // the cancelled tone: the warning mixed toward the paper
  const cancelledTone = React.useMemo(
    () => AppUtils.mix(theme.palette.warning.main, theme.palette.background.paper, 0.4),
    [theme]
  )

  // the logic stays with the view: the shell owns presentation only
  const onClickCopy = async () => {
    try {
      await props.onCopy(message.id)
      return true
    } catch (err) {
      UiMethod.showErrorMessage(t(String(err)))
      return false
    }
  }

  const onClickDownload = async () => {
    try {
      return await props.onDownload(message.id)
    } catch (err) {
      UiMethod.showErrorMessage(t(String(err)))
      return false
    }
  }

  // the view switch persists the show type; switching to translate
  // generates an empty column — the cache lives on the Rust side
  const onClickTranslate = async () => {
    const next = showType === 'translate' ? 'text' : 'translate'
    try {
      await props.onShowType(message.id, next)
      if (next === 'translate') await props.onTranslate(message.id)
    } catch (err) {
      UiMethod.showErrorMessage(t(String(err)))
    }
  }

  // the view switch persists the show type; the summary of an empty
  // column is spawned by the command itself
  const onClickSummary = async () => {
    try {
      await props.onShowType(message.id, showType === 'summary' ? 'text' : 'summary')
    } catch (err) {
      UiMethod.showErrorMessage(t(String(err)))
    }
  }

  // the view switch persists the show type
  const onClickThinking = async () => {
    try {
      await props.onShowType(message.id, showType === 'thinking' ? 'text' : 'thinking')
    } catch (err) {
      UiMethod.showErrorMessage(t(String(err)))
    }
  }

  // the view switch persists the show type
  const onClickSource = async () => {
    try {
      await props.onShowType(message.id, showType === 'source' ? 'text' : 'source')
    } catch (err) {
      UiMethod.showErrorMessage(t(String(err)))
    }
  }

  // the collapse persists the flag; the clamped content unfolds on click
  const onClickCollapse = async () => {
    try {
      await props.onSetCollapsed(message.id, !message.collapsed)
    } catch (err) {
      UiMethod.showErrorMessage(t(String(err)))
    }
  }

  // the toggle row: each entry carries its own availability gate
  const toggles = [
    !message.collapsed &&
      isFinal &&
      props.onShowType && {
        key: 'source',
        Icon: Code,
        size: 16,
        onClick: onClickSource,
        active: showType === 'source',
      },
    !message.collapsed &&
      message.thinking &&
      props.onShowType && {
        key: 'thinking',
        Icon: Psychology,
        onClick: onClickThinking,
        active: showType === 'thinking',
      },
    !message.collapsed &&
      isFinal &&
      props.canSummarize && {
        key: 'summary',
        Icon: AutoAwesome,
        size: 16,
        onClick: onClickSummary,
        active: showType === 'summary',
      },
    !message.collapsed &&
      isFinal &&
      props.onTranslate &&
      props.onShowType && {
        key: 'translate',
        Icon: Translate,
        size: 16,
        onClick: onClickTranslate,
        active: showType === 'translate',
      },
  ].filter(Boolean)

  // the live preview: the last complete sentence of the growing
  // thoughts, at most one change per second — the full reasoning
  // stays on the toggle
  const thinkingPreview = useThinkingPreview(isProgress ? message.thinking : undefined)

  return (
    <MessageBubble
      tone={
        isError
          ? theme.palette.error.light
          : isCancelled
            ? cancelledTone
            : theme.palette.bubble.main
      }
      caption={[message.author, message.time].filter(Boolean).join(' · ')}
      captionColor={isError ? 'error.main' : undefined}
      collapsed={message.collapsed}
      onToggleCollapse={isFinal && props.onSetCollapsed ? onClickCollapse : undefined}
      onCopy={!isProgress && message.text ? onClickCopy : undefined}
      onDownload={!isProgress && message.text ? onClickDownload : undefined}
      primary={!isProgress ? [{ key: 'delete', Icon: DeleteOutline, onClick: props.onDelete }] : []}
      toggles={toggles}
    >
      {isError ? (
        <Typography variant={'body2'} color={'text.primary'}>
          {message.text}
        </Typography>
      ) : showType === 'source' ? (
        <Typography
          variant={'body2'}
          color={'text.primary'}
          sx={{ whiteSpace: 'pre-wrap', fontSize: props.fontSize }}
        >
          {message.text}
        </Typography>
      ) : showType === 'summary' ? (
        <Typography
          variant={'body2'}
          color={'text.primary'}
          sx={{ whiteSpace: 'pre-line', fontSize: props.fontSize }}
        >
          {message.summary ?? t('chat.t_summarizing')}
        </Typography>
      ) : showType === 'translate' ? (
        props.translation ? (
          <DeferredMarkdown
            text={props.translation}
            fontSize={props.fontSize}
            immediate={props.immediate}
          />
        ) : (
          <Typography variant={'body2'} color={'text.primary'}>
            {t('chat.t_translating')}
          </Typography>
        )
      ) : showType === 'thinking' ? (
        <Typography
          variant={'body2'}
          color={'text.primary'}
          sx={{ whiteSpace: 'pre-line', fontSize: props.fontSize }}
        >
          {message.thinking}
        </Typography>
      ) : isCancelled ? (
        <>
          <Typography variant={'body2'} color={'warning.main'}>
            {t('chat.t_cancelled')}
          </Typography>
          {message.text && (
            <>
              <Divider sx={{ my: 1.5, borderColor: cancelledTone, borderBottomWidth: 2 }} />
              <DeferredMarkdown
                text={message.text}
                fontSize={props.fontSize}
                immediate={props.immediate}
              />
            </>
          )}
        </>
      ) : message.text ? (
        <DeferredMarkdown
          text={message.text}
          fontSize={props.fontSize}
          immediate={props.immediate}
        />
      ) : thinkingPreview ? (
        <Typography
          variant={'body2'}
          color={'text.secondary'}
          sx={{ fontStyle: 'italic', fontSize: props.fontSize }}
        >
          {`${AppUtils.thinkingIcon()} ${thinkingPreview}`}
        </Typography>
      ) : (
        <Typography variant={'body2'} color={'text.primary'}>
          {/* the growing answer shows the placeholder until the first text */}
          {message.status === 'progress' ? t('chat.t_generating') : t('chat.t_empty_answer')}
        </Typography>
      )}
    </MessageBubble>
  )
}

ModelBubble.propTypes = {
  message: PropTypes.shape({
    author: PropTypes.string,
    time: PropTypes.string.isRequired,
    status: PropTypes.oneOf(['complete', 'progress', 'cancelled', 'error']).isRequired,
    // which artifact the bubble shows
    showType: PropTypes.oneOf(['text', 'translate', 'summary', 'source', 'thinking']).isRequired,
    text: PropTypes.string.isRequired,
    thinking: PropTypes.string,
    summary: PropTypes.string,
    collapsed: PropTypes.bool,
  }).isRequired,
  // the message text size in px
  fontSize: PropTypes.number.isRequired,
  // the shown translation: live while streaming, stored otherwise
  translation: PropTypes.string,
  // a translation request is running for this message
  translating: PropTypes.bool,
  // copies the message: the ids go to Rust, the text is built there
  onCopy: PropTypes.func,
  // saves the shown view in Downloads as markdown: the ids go to
  // Rust, the content is built there
  onDownload: PropTypes.func,
  // switches to the translate view and generates an empty column;
  // undefined hides the action — the translation model is not set
  onTranslate: PropTypes.func,
  // persists the show type of the bubble
  onShowType: PropTypes.func,
  // persists the collapsed flag of the bubble
  onSetCollapsed: PropTypes.func,
  // the light task model is set — the summary switch is available
  canSummarize: PropTypes.bool,
  // opens the delete confirmation: the message and everything below
  onDelete: PropTypes.func.isRequired,
  // the visible tail renders markdown without the lazy upgrade
  immediate: PropTypes.bool,
}
