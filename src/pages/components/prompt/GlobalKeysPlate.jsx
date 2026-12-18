/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: Global prompt keys plate: the static catalog the send substitutes.
 */
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { Alert, Box, List, ListItem, Typography } from '@mui/material'

import { useGlobalPromptKeys } from '../../../core'

export function GlobalKeysPlate(props) {
  const { t } = useTranslation()
  const { keys } = useGlobalPromptKeys()
  if (!keys) {
    return null
  }
  const rows = keys
    .filter(key => (props.stableOnly ? key.stable : true))
    .filter(key => !(props.exclude ?? []).includes(key.name))
  if (rows.length === 0) {
    return null
  }
  return (
    <Alert severity={'info'} sx={{ borderRadius: 2 }}>
      <Typography variant={'body2'} color={'text.secondary'}>
        {t('prompt.t_global_keys')}
      </Typography>
      <List dense disablePadding sx={{ mt: 0.5 }}>
        {rows.map(key => (
          <ListItem key={key.name} disableGutters sx={{ py: 0.25 }}>
            <Box
              component={'span'}
              sx={{ fontFamily: 'monospace', marginRight: 1, color: 'text.primary' }}
            >
              {`{${key.name}}`}
            </Box>
            <Typography variant={'body2'} color={'text.secondary'}>
              {t(key.description)}
            </Typography>
          </ListItem>
        ))}
      </List>
    </Alert>
  )
}

GlobalKeysPlate.propTypes = {
  // stable keys only: the texts riding the cached system block
  stableOnly: PropTypes.bool,
  // the token names to hide: the template variables shown beside
  exclude: PropTypes.arrayOf(PropTypes.string),
}
