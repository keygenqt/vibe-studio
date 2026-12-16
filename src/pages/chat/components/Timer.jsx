/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The elapsed timer: the m:ss count from the mount, one tick per second.
 */
import * as React from 'react'
import { Typography } from '@mui/material'

export function Timer() {
  const startedAt = React.useRef(Date.now())
  const [elapsed, setElapsed] = React.useState(0)
  // the hour is the cap: the label freezes at `1h+`, the counter stops
  const hour = 60 * 60 * 1000

  React.useEffect(() => {
    const timer = setInterval(() => {
      const next = Date.now() - startedAt.current
      if (next >= hour) {
        clearInterval(timer)
        setElapsed(hour)
      } else {
        setElapsed(next)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const minutes = Math.floor(elapsed / 60000)
  const seconds = Math.floor((elapsed % 60000) / 1000)

  return (
    <Typography
      variant={'caption'}
      color={'text.secondary'}
      sx={{ fontVariantNumeric: 'tabular-nums' }}
    >
      {elapsed >= hour ? (
        '1h+'
      ) : (
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      )}
    </Typography>
  )
}
