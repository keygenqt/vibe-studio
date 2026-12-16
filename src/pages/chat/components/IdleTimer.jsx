/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The send timer: the cache age from the send gesture, through the stream and the idle after, capped at an hour.
 */
import * as React from 'react'
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import Schedule from '@mui/icons-material/Schedule'

// the hour is the cap: the label freezes at `1h+`, the counter stops
const HOUR = 60 * 60 * 1000

export function IdleTimer(props) {
  // the lazy init: the route back may sit past the cap already — the
  // first paint carries the real value, no `00:00` frame
  const [elapsed, setElapsed] = React.useState(() =>
    props.since === null ? 0 : Math.min(Date.now() - props.since, HOUR)
  )

  // the store owns the base: the send gesture stamps it, the counter
  // restarts from zero and ticks through the stream and the idle after;
  // `since` null hides the counter, a stale base freezes at the cap
  React.useEffect(() => {
    if (props.since === null) {
      setElapsed(0)
      return
    }
    const next = Date.now() - props.since
    if (next >= HOUR) {
      setElapsed(HOUR)
      return
    }
    setElapsed(next)
    const timer = setInterval(() => {
      const tick = Date.now() - props.since
      if (tick >= HOUR) {
        clearInterval(timer)
        setElapsed(HOUR)
      } else {
        setElapsed(tick)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [props.since])

  if (props.since === null) return null

  const minutes = Math.floor(elapsed / 60000)
  const seconds = Math.floor((elapsed % 60000) / 1000)

  return (
    <Box component={'span'} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
      <Schedule sx={{ fontSize: 13, color: 'text.secondary', paddingRight: '2px' }} />
      <Typography
        variant={'caption'}
        noWrap
        color={'text.secondary'}
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {elapsed >= HOUR
          ? '1h+'
          : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`}
      </Typography>
    </Box>
  )
}

IdleTimer.propTypes = {
  // the epoch of the last send gesture; null hides the counter
  since: PropTypes.number,
}
