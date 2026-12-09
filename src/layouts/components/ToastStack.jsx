/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The toast stack: the severity toasts stacked over the bottom-left corner.
 */
import PropTypes from 'prop-types'
import { Alert, Snackbar, Stack, useTheme } from '@mui/material'
import Fade from '@mui/material/Fade'
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded'
import ErrorRounded from '@mui/icons-material/ErrorRounded'
import InfoRounded from '@mui/icons-material/InfoRounded'

// the severity surfaces: the icon and the palette token per kind
const SEVERITIES = {
  error: { Icon: ErrorRounded, token: 'error' },
  success: { Icon: CheckCircleRounded, token: 'success' },
  info: { Icon: InfoRounded, token: 'info' },
}

export function ToastStack(props) {
  const theme = useTheme()
  return (
    // the host owns the corner: the snackbars are static and stack upward
    <Stack
      spacing={1}
      sx={{
        position: 'fixed',
        bottom: 20,
        left: 20,
        zIndex: theme.zIndex.snackbar,
        alignItems: 'flex-start',
      }}
    >
      {props.messages.map(message => {
        const { Icon, token } = SEVERITIES[message.severity] ?? SEVERITIES.info
        return (
          <Snackbar
            key={`${message.text}:${message.stamp}`}
            open
            autoHideDuration={theme.transitions.duration.autoHide}
            slots={{ transition: Fade }}
            // the click on one toast is outside the others: the clickaway
            // reason keeps the neighbors stacked
            onClose={(_event, reason) => {
              if (reason === 'clickaway') return
              props.onClose(message.text)
            }}
            sx={{
              position: 'static',
              '& .MuiAlert-action': { pl: 1.5 },
            }}
          >
            <Alert
              severity={message.severity}
              icon={
                <Icon
                  sx={theme => ({
                    color:
                      theme.palette.mode === 'light'
                        ? theme.darken(theme.palette[token].light, 0.6)
                        : theme.lighten(theme.palette[token].light, 0.6),
                  })}
                />
              }
              onClose={() => props.onClose(message.text)}
              sx={theme => ({
                borderRadius: 2,
                border: 1,
                borderColor: theme.alpha(theme.palette[token].main, 0.3),
              })}
            >
              {message.text}
            </Alert>
          </Snackbar>
        )
      })}
    </Stack>
  )
}

ToastStack.propTypes = {
  messages: PropTypes.arrayOf(
    PropTypes.shape({
      severity: PropTypes.oneOf(['error', 'success', 'info']).isRequired,
      text: PropTypes.string.isRequired,
      stamp: PropTypes.number.isRequired,
    })
  ),
  onClose: PropTypes.func.isRequired,
}
