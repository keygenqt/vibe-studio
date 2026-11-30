/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: A group row card: the optional grip, name, model, chevron.
 */
import PropTypes from 'prop-types'
import { Card, CardActionArea, Stack, Typography } from '@mui/material'
import ChevronRightOutlined from '@mui/icons-material/ChevronRightOutlined'

import { GripHandle, GroupAvatar } from '../../components'

export function GroupChatCard(props) {
  return (
    <Stack
      direction={'row'}
      spacing={1}
      alignItems={'center'}
      sx={{ minWidth: 0, ...props.itemStyle }}
    >
      {props.handleProps && (
        <GripHandle handleProps={props.handleProps} dragging={props.dragging} />
      )}
      <Card variant={'outlined'} sx={{ borderRadius: 2, flexShrink: 0, flexGrow: 1, minWidth: 0 }}>
        <CardActionArea onClick={props.onConfigure}>
          <Stack direction={'row'} spacing={2} alignItems={'center'} sx={{ p: 2 }}>
            <GroupAvatar
              name={props.groupChat.name}
              icon={props.groupChat.icon}
              color={props.groupChat.iconColor}
            />
            <Stack spacing={0.25} sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography noWrap sx={{ minWidth: 0 }}>
                {props.groupChat.name}
              </Typography>
              <Typography variant={'body2'} noWrap sx={{ fontFamily: 'monospace' }}>
                {props.model ? props.model.name : '—'}
              </Typography>
            </Stack>
            <ChevronRightOutlined color={'action'} />
          </Stack>
        </CardActionArea>
      </Card>
    </Stack>
  )
}

GroupChatCard.propTypes = {
  groupChat: PropTypes.shape({
    name: PropTypes.string.isRequired,
    icon: PropTypes.string,
    iconColor: PropTypes.string,
  }).isRequired,
  model: PropTypes.shape({
    name: PropTypes.string.isRequired,
  }),
  // the reorder grip: present on the settings list, absent elsewhere
  handleProps: PropTypes.object,
  dragging: PropTypes.bool,
  itemStyle: PropTypes.object,
  onConfigure: PropTypes.func.isRequired,
}
