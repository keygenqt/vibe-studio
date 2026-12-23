/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['chat', 'groups_chat']
 * INFO: The sidebar header with add-chat.
 */
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { Stack, Typography } from '@mui/material'
import Add from '@mui/icons-material/Add'

import { TooltipIconButton } from '../../components/buttons'

export function SidebarTitle(props) {
  const { t } = useTranslation()

  return (
    <Stack
      width={1}
      direction={'row'}
      spacing={1}
      sx={{
        justifyContent: 'space-between',
      }}
    >
      <Typography variant={'h5'} color={'text.primary'}>
        {t('main.t_chats')}
      </Typography>
      {props.canAdd && (
        <TooltipIconButton size={'mini'} title={t('main.t_add_chat')} onClick={props.onAdd}>
          <Add />
        </TooltipIconButton>
      )}
    </Stack>
  )
}

SidebarTitle.propTypes = {
  canAdd: PropTypes.bool.isRequired,
  onAdd: PropTypes.func.isRequired,
}
