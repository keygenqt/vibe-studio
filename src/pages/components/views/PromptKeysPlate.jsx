/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: Prompt keys plate: the key catalog and the prompt variables the send substitutes.
 */
import * as React from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { Alert, Box, List, ListItem, Typography } from '@mui/material'

import { AppMethod, useGlobalPromptKeys } from '../../../core'

// the copied key paints the accent for this window; the registry
// hides the unmounted plate's timers from the clicker
const flashRegistry = new Map()
const flashKey = name => flashRegistry.get(name)?.()

// one clickable key token: copies on the click, paints the accent
// for 2 s — the same response as the code block copy
function KeyToken(props) {
  const [copied, setCopied] = React.useState(false)
  const timer = React.useRef(null)
  React.useEffect(() => () => timer.current && clearTimeout(timer.current), [])
  React.useEffect(() => {
    if (props.name == null) return undefined
    const paint = () => {
      setCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1000)
      return undefined
    }
    flashRegistry.set(props.name, paint)
    return () => {
      if (flashRegistry.get(props.name) === paint) flashRegistry.delete(props.name)
    }
  }, [props.name])
  const onClick = () => {
    AppMethod.clipboardWriteText(`{${props.name}}`).then(flashKey(props.name)).catch(() => {})
  }
  return (
    <Box
      component={'span'}
      onClick={onClick}
      sx={theme => ({
        fontFamily: 'monospace',
        marginRight: 1,
        color: copied ? 'primary.main' : 'text.primary',
        cursor: 'pointer',
        '&:hover': { color: 'primary.main' },
        transition: theme.transitions.create('color', {
          duration: theme.transitions.duration.short,
        }),
      })}
    >
      {`{${props.name}}`}
    </Box>
  )
}

export function PromptKeysPlate(props) {
  const { t } = useTranslation()
  const { keys } = useGlobalPromptKeys()
  if (!keys) {
    return null
  }
  const rows = keys
    .filter(key => (props.stableOnly ? key.stable : true))
    .filter(key => !(props.exclude ?? []).includes(key.name))
  const variables = props.variables ?? []
  // the variables keep the plate alive when every key is filtered out
  if (rows.length === 0 && variables.length === 0) {
    return null
  }
  return (
    <Alert severity={'info'} sx={{ borderRadius: 2 }}>
      {rows.length > 0 && (
        <>
          <Typography variant={'body2'} color={'text.secondary'}>
            {t('prompt.t_global_keys')}
          </Typography>
          <List dense disablePadding sx={{ mt: 0.5 }}>
            {rows.map(key => (
              <ListItem key={key.name} disableGutters sx={{ py: 0.25 }}>
                <KeyToken name={key.name} />
                <Typography variant={'body2'} color={'text.secondary'}>
                  {t(key.description)}
                </Typography>
              </ListItem>
            ))}
          </List>
        </>
      )}
      {variables.length > 0 && (
        <>
          <Typography
            variant={'body2'}
            color={'text.secondary'}
            sx={{ mt: rows.length > 0 ? 1.5 : 0 }}
          >
            {t('prompt.t_variables')}
          </Typography>
          <List dense disablePadding sx={{ mt: 0.5 }}>
            {variables.map(variable => (
              <ListItem key={variable.name} disableGutters sx={{ py: 0.25 }}>
                <KeyToken name={variable.name} />
                <Typography variant={'body2'} color={'text.secondary'}>
                  {t(variable.description)}
                </Typography>
              </ListItem>
            ))}
          </List>
        </>
      )}
    </Alert>
  )
}

PromptKeysPlate.propTypes = {
  // stable keys only: the texts riding the cached system block
  stableOnly: PropTypes.bool,
  // the token names to hide: the template variables listed below
  exclude: PropTypes.arrayOf(PropTypes.string),
  // the template variables of the prompt: the second group of the plate
  variables: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      description: PropTypes.string.isRequired,
    })
  ),
}
