/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The message action bar: view toggles and row actions; a passed handler shows its button.
 */
import * as React from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { Divider, IconButton, Stack } from '@mui/material'
import SaveAlt from '@mui/icons-material/SaveAlt'
import ContentCopy from '@mui/icons-material/ContentCopy'
import DeleteOutline from '@mui/icons-material/DeleteOutline'
import Refresh from '@mui/icons-material/Refresh'
import Code from '@mui/icons-material/Code'
import Psychology from '@mui/icons-material/Psychology'
import AutoAwesome from '@mui/icons-material/AutoAwesome'
import Translate from '@mui/icons-material/Translate'
import DataObject from '@mui/icons-material/DataObject'

import { UiMethod } from '../../../core'

// the shared shell of one action button: the icon paints the accent
// while active
function ActionButton(props) {
  return (
    <IconButton size={'small'} onClick={props.onClick} sx={{ minWidth: '26px' }}>
      <props.Icon
        sx={{ fontSize: props.size ?? 17, color: props.active ? 'primary.main' : 'text.secondary' }}
      />
    </IconButton>
  )
}

ActionButton.propTypes = {
  Icon: PropTypes.elementType.isRequired,
  size: PropTypes.number,
  onClick: PropTypes.func.isRequired,
  active: PropTypes.bool,
}

export function MessageActions(props) {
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

  // the divider sits between the groups only when both hold buttons
  const hasToggles = Boolean(
    props.onSource || props.onThinking || props.onSummary || props.onTranslate || props.onPrompt
  )
  const hasActions = Boolean(props.onDownload || props.onCopy || props.onDelete || props.onRefresh)

  return (
    <Stack direction={'row'} spacing={0.5}>
      {props.onSource && (
        <ActionButton Icon={Code} size={16} onClick={props.onSource} active={props.sourceActive} />
      )}
      {props.onThinking && (
        <ActionButton Icon={Psychology} onClick={props.onThinking} active={props.thinkingActive} />
      )}
      {props.onSummary && (
        <ActionButton
          Icon={AutoAwesome}
          size={16}
          onClick={props.onSummary}
          active={props.summaryActive}
        />
      )}
      {props.onTranslate && (
        <ActionButton
          Icon={Translate}
          size={16}
          onClick={props.onTranslate}
          active={props.translateActive}
        />
      )}
      {props.onPrompt && (
        <ActionButton
          Icon={DataObject}
          size={16}
          onClick={props.onPrompt}
          active={props.promptActive}
        />
      )}
      {hasToggles && hasActions && (
        <Divider orientation={'vertical'} flexItem sx={{ alignSelf: 'center', height: 16 }} />
      )}
      {props.onDownload && (
        <ActionButton Icon={SaveAlt} size={14} onClick={onClickDownload} active={saved} />
      )}
      {props.onCopy && (
        <ActionButton Icon={ContentCopy} size={14} onClick={onClickCopy} active={copied} />
      )}
      {props.onDelete && <ActionButton Icon={DeleteOutline} onClick={props.onDelete} />}
      {props.onDelete && props.onRefresh && (
        <Divider orientation={'vertical'} flexItem sx={{ alignSelf: 'center', height: 16 }} />
      )}
      {props.onRefresh && <ActionButton Icon={Refresh} onClick={props.onRefresh} />}
    </Stack>
  )
}

MessageActions.propTypes = {
  // the view toggles, left of the divider; undefined hides the button
  onSource: PropTypes.func,
  sourceActive: PropTypes.bool,
  onThinking: PropTypes.func,
  thinkingActive: PropTypes.bool,
  onSummary: PropTypes.func,
  summaryActive: PropTypes.bool,
  onTranslate: PropTypes.func,
  translateActive: PropTypes.bool,
  onPrompt: PropTypes.func,
  promptActive: PropTypes.bool,
  // the row actions, right of the divider; undefined hides the button
  // the copy logic of the view: resolves `true` on success
  onCopy: PropTypes.func,
  // saves the shown view in Downloads; resolves with the written path
  onDownload: PropTypes.func,
  // opens the delete confirmation
  onDelete: PropTypes.func,
  // opens the resend confirmation
  onRefresh: PropTypes.func,
}
