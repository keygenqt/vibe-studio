/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: A prompt row card: the optional grip, the key and kind chip, chevron.
 */
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { Card, CardActionArea, Chip, Stack, Typography } from '@mui/material'
import ChevronRightOutlined from '@mui/icons-material/ChevronRightOutlined'

import { GripHandle } from '../../components'

export function PromptCard(props) {
  const { t } = useTranslation()
  const isApp = props.prompt.kind !== 'custom'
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
      <Card variant={'outlined'} sx={{ borderRadius: 2, flexGrow: 1, minWidth: 0 }}>
        <CardActionArea onClick={props.onConfigure}>
          <Stack direction={'row'} spacing={2} alignItems={'center'} sx={{ p: 2 }}>
            <Stack spacing={0.25} sx={{ flexGrow: 1, minWidth: 0 }}>
              <Stack direction={'row'} spacing={1} alignItems={'center'} sx={{ minWidth: 0 }}>
                <Typography noWrap sx={{ minWidth: 0, fontFamily: 'monospace' }}>
                  {props.prompt.key}
                </Typography>
                <Chip
                  label={t(`prompts.t_chip_${props.prompt.kind}`)}
                  size={'small'}
                  color={
                    props.prompt.kind === 'global'
                      ? 'secondary'
                      : props.prompt.kind === 'system'
                        ? 'default'
                        : 'primary'
                  }
                  variant={'outlined'}
                  sx={{ height: 20, fontSize: 11, flexShrink: 0 }}
                />
              </Stack>
              <Typography variant={'body2'} noWrap color={'text.secondary'}>
                {isApp ? t(`prompts.t_${props.prompt.key}_description`) : props.prompt.text}
              </Typography>
            </Stack>
            <ChevronRightOutlined color={'action'} />
          </Stack>
        </CardActionArea>
      </Card>
    </Stack>
  )
}

PromptCard.propTypes = {
  prompt: PropTypes.shape({
    key: PropTypes.string.isRequired,
    // a system row carries `null` until the first override
    text: PropTypes.string,
    kind: PropTypes.string.isRequired,
  }).isRequired,
  // the reorder grip: present on the custom section, absent on the system one
  handleProps: PropTypes.object,
  dragging: PropTypes.bool,
  itemStyle: PropTypes.object,
  onConfigure: PropTypes.func.isRequired,
}
