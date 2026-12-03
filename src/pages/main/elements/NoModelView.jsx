/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The no-model placeholder of the chat area: the group has no model.
 */
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Box, Button, Stack, Typography } from '@mui/material'
import Edit from '@mui/icons-material/Edit'
import SmartToy from '@mui/icons-material/SmartToy'

import { AppRoutes } from '../../../constants'
import { AppNav } from '../../../utils'

export function NoModelView(props) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  return (
    // the same paper card as the chat placeholder: white, rounded, full area
    <Box height={1} sx={{ backgroundColor: 'background.paper', borderRadius: 2 }}>
      <Stack height={1} spacing={2} sx={{ justifyContent: 'center', alignItems: 'center' }}>
        <SmartToy sx={{ fontSize: 48, color: 'text.secondary' }} />
        <Typography variant={'h6'} color={'text.primary'}>
          {t('main.t_group_model_required')}
        </Typography>
        <Button
          variant={'outlined'}
          startIcon={<Edit color="primary.main" />}
          onClick={() => AppNav.open(navigate, AppRoutes.groupChat(props.groupId))}
        >
          {t('main.t_edit_group')}
        </Button>
      </Stack>
    </Box>
  )
}

NoModelView.propTypes = {
  // the group without a model: the edit page opens it
  groupId: PropTypes.number.isRequired,
}
