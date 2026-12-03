/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: Sidebar group row: badge, model, collapse toggle.
 */
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { Card, ListItemButton, Stack, Typography } from '@mui/material'
import ExpandMore from '@mui/icons-material/ExpandMore'
import KeyboardArrowRight from '@mui/icons-material/KeyboardArrowRight'

import { TooltipIconButton } from '../../components/buttons'
import { GroupAvatar } from '../../components'

export function GroupItem(props) {
  const { t } = useTranslation()
  return (
    <Card elevation={0} sx={{ borderRadius: 2, overflow: 'hidden', backgroundColor: 'panel.main' }}>
      <ListItemButton
        selected={props.active}
        onClick={props.onActivate}
        sx={{ px: '8px', py: '6px' }}
      >
        <Stack
          direction={'row'}
          spacing={2}
          alignItems={'center'}
          sx={{ flexGrow: 1, minWidth: 0 }}
        >
          <GroupAvatar
            name={props.name}
            icon={props.icon}
            color={props.color}
            active={props.active}
          />
          <Stack spacing={0.25} sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography noWrap color={'text.primary'} sx={{ minWidth: 0 }}>
              {props.name}
            </Typography>
            {/* undefined — the catalog is still loading, null — the model is unset or stale */}
            <Typography
              variant={'caption'}
              noWrap
              color={'text.secondary'}
              sx={{ fontFamily: typeof props.model === 'string' ? 'monospace' : undefined }}
            >
              {props.model === undefined ? '—' : (props.model ?? t('main.t_group_no_model'))}
            </Typography>
          </Stack>
        </Stack>
        {props.onToggle && (
          <TooltipIconButton
            size={'mini'}
            title={t('main.t_group_collapse')}
            onClick={event => {
              event.stopPropagation()
              props.onToggle()
            }}
          >
            {props.collapsed ? <KeyboardArrowRight /> : <ExpandMore />}
          </TooltipIconButton>
        )}
      </ListItemButton>
    </Card>
  )
}

GroupItem.propTypes = {
  name: PropTypes.string.isRequired,
  icon: PropTypes.string,
  color: PropTypes.string,
  model: PropTypes.string,
  active: PropTypes.bool,
  collapsed: PropTypes.bool,
  onActivate: PropTypes.func.isRequired,
  onToggle: PropTypes.func,
}
