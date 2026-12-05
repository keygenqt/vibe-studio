/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The rename dialog: the manual chat name over the clicked title.
 */
import * as React from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from '@mui/material'

export function RenameDialog(props) {
  const { t } = useTranslation()
  // the field starts with the shown title: the pool names arrive
  // translated, the custom ones return as stored
  const [name, setName] = React.useState('')

  React.useEffect(() => {
    if (props.open) setName(props.name)
  }, [props.open, props.name])

  // the save gate: nothing to send — empty or unchanged
  const canSave = name.trim().length > 0 && name !== props.name

  const onConfirm = () => {
    if (!canSave || props.busy) return
    props.onConfirm(name)
  }

  return (
    <Dialog open={props.open} onClose={props.onCancel}>
      <DialogTitle>{t('chat.t_chat_rename_title')}</DialogTitle>
      <DialogContent>
        <DialogContentText>{props.name}</DialogContentText>
        <TextField
          autoFocus
          fullWidth
          size={'small'}
          value={name}
          onChange={event => setName(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter') {
              event.preventDefault()
              onConfirm()
            }
          }}
          sx={{ mt: 2 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={props.onCancel}>{t('common.t_cancel')}</Button>
        <Button variant={'contained'} disabled={!canSave || props.busy} onClick={onConfirm}>
          {t('common.t_save')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

RenameDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  // the shown title: the field starts with it and the gate compares against it
  name: PropTypes.string.isRequired,
  // the rename runs: the confirm waits
  busy: PropTypes.bool,
  // receives the fresh name
  onConfirm: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
}
