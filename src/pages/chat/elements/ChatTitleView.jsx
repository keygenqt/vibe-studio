/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The chat title bar: the name, compress, context info and settings.
 */
import * as React from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { Box, Button, CircularProgress, Divider, Stack, Typography } from '@mui/material'
import ArrowDownward from '@mui/icons-material/ArrowDownward'
import ArrowUpward from '@mui/icons-material/ArrowUpward'
import Compress from '@mui/icons-material/Compress'
import Refresh from '@mui/icons-material/Refresh'
import VerticalAlignTop from '@mui/icons-material/VerticalAlignTop'
import VerticalAlignBottom from '@mui/icons-material/VerticalAlignBottom'

import { TooltipIconButton } from '../../components/buttons'
import { UiMethod } from '../../../core'

import { CompressDialog } from './CompressDialog'
import { RenameDialog } from './RenameDialog'

export function ChatTitleView(props) {
  const { t } = useTranslation()
  const [renaming, setRenaming] = React.useState(false)
  const [renameOpen, setRenameOpen] = React.useState(false)
  const [compressOpen, setCompressOpen] = React.useState(false)
  const [compressing, setCompressing] = React.useState(false)

  // the auto-generation: the button waits, the failure lands in the snackbar
  const onRegenerate = () => {
    if (renaming) return
    setRenaming(true)
    Promise.resolve(props.onRegenerate())
      .catch(err => UiMethod.showErrorMessage(t(String(err))))
      .finally(() => setRenaming(false))
  }

  // the manual rename: the dialog confirms first, the failure lands in the snackbar
  const onRename = name => {
    if (renaming) return
    setRenameOpen(false)
    setRenaming(true)
    Promise.resolve(props.onRename(name))
      .catch(err => UiMethod.showErrorMessage(t(String(err))))
      .finally(() => setRenaming(false))
  }

  // the dialog confirms first: the switch picks the model, the
  // failure lands in the snackbar
  const onCompress = useTaskModel => {
    if (compressing) return
    setCompressOpen(false)
    setCompressing(true)
    Promise.resolve(props.onCompress(useTaskModel))
      .catch(err => UiMethod.showErrorMessage(t(String(err))))
      .finally(() => setCompressing(false))
  }

  return (
    <>
      <Box
        sx={{
          flexShrink: 0,
          minHeight: 45,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderRadius: 2,
          backgroundColor: 'background.paper',
          boxSizing: 'border-box',
          px: 2,
          py: 1,
        }}
      >
        <Stack direction={'row'} spacing={1} alignItems={'center'} sx={{ minWidth: 0, mr: 1 }}>
          <Typography
            variant={'h5'}
            color={'text.primary'}
            noWrap
            onClick={() => setRenameOpen(true)}
            sx={{ minWidth: 0, cursor: 'pointer', '&:hover': { color: 'primary.main' } }}
          >
            {props.name}
          </Typography>
          {props.canRename && (
            <TooltipIconButton size={'mini'} title={t('chat.t_chat_rename')} onClick={onRegenerate}>
              {renaming ? <CircularProgress size={18} color={'inherit'} /> : <Refresh />}
            </TooltipIconButton>
          )}
        </Stack>
        <Stack direction={'row'} spacing={1} alignItems={'center'}>
          {props.canScrollUp && (
            <TooltipIconButton
              size={'mini'}
              title={t('chat.t_scroll_up')}
              onClick={props.onScrollUp}
            >
              <ArrowUpward />
            </TooltipIconButton>
          )}
          {props.canScrollDown && (
            <TooltipIconButton
              size={'mini'}
              title={t('chat.t_scroll_down')}
              onClick={props.onScrollDown}
            >
              <ArrowDownward />
            </TooltipIconButton>
          )}
          {(props.canScrollDown || props.canScrollUp) && (
            <Divider orientation={'vertical'} flexItem sx={{ alignSelf: 'center', height: 16 }} />
          )}
          <TooltipIconButton
            size={'mini'}
            title={t('chat.t_scroll_step_up')}
            disabled={!props.canStepUp}
            onClick={props.onStepUp}
          >
            <VerticalAlignTop />
          </TooltipIconButton>
          <TooltipIconButton
            size={'mini'}
            title={t('chat.t_scroll_step_down')}
            disabled={!props.canStepDown}
            onClick={props.onStepDown}
          >
            <VerticalAlignBottom />
          </TooltipIconButton>
          {props.canCompress && (
            <Divider orientation={'vertical'} flexItem sx={{ alignSelf: 'center', height: 16 }} />
          )}
          {props.canCompress && (
            <Button
              size={'small'}
              disabled={compressing}
              startIcon={
                compressing ? (
                  <CircularProgress size={14} color={'inherit'} />
                ) : (
                  <Compress sx={{ fontSize: 20 }} />
                )
              }
              onClick={() => setCompressOpen(true)}
              sx={{ color: 'text.secondary' }}
            >
              {t('chat.t_chat_compress')}
            </Button>
          )}
        </Stack>
      </Box>
      <CompressDialog
        open={compressOpen}
        hasTaskModel={props.hasTaskModel}
        busy={compressing}
        onCancel={() => setCompressOpen(false)}
        onConfirm={onCompress}
      />
      <RenameDialog
        open={renameOpen}
        name={props.name}
        busy={renaming}
        onCancel={() => setRenameOpen(false)}
        onConfirm={onRename}
      />
    </>
  )
}

ChatTitleView.propTypes = {
  name: PropTypes.string.isRequired,
  canRename: PropTypes.bool,
  // the auto-generation of the name; gated by canRename
  onRegenerate: PropTypes.func.isRequired,
  // the manual rename through the dialog; receives the fresh name
  onRename: PropTypes.func.isRequired,
  // the history has messages to compress
  canCompress: PropTypes.bool,
  // the heavy task model is set — the dialog shows the switch
  hasTaskModel: PropTypes.bool,
  // receives the switch state: the heavy model or the chat's one
  onCompress: PropTypes.func.isRequired,
  // the history sits above the bottom — the down button shows
  canScrollDown: PropTypes.bool,
  // jumps the history to its bottom
  onScrollDown: PropTypes.func,
  // the history sits at the bottom — the up button shows
  canScrollUp: PropTypes.bool,
  // jumps the history to its top
  onScrollUp: PropTypes.func,
  // the content above/below the viewport — the step shows
  canStepUp: PropTypes.bool,
  canStepDown: PropTypes.bool,
  onStepUp: PropTypes.func,
  onStepDown: PropTypes.func,
}
