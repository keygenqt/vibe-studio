/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['hooks', 'states']
 * INFO: Cache reset read: the cache collapse of the latest answer pair as a flag.
 */
import * as React from 'react'

import { CACHE_RESET_JUMP } from '../../../constants'

export function useCacheReset(chatId, history) {
  const [cacheReset, setCacheReset] = React.useState(false)
  const lastMeasuredId = React.useRef(null)

  // the fresh chat: the tracker restarts, the flag goes with it
  React.useEffect(() => {
    lastMeasuredId.current = null
    setCacheReset(false)
  }, [chatId])

  React.useEffect(() => {
    // the last two measured answers: a reported cache figure only —
    // hosts without the report stay silent by construction
    const measured = (history ?? []).filter(
      message => message.messageType === 'assistant' && message.tokensCached != null
    )
    const fresh = measured[measured.length - 1] ?? null
    const prev = measured[measured.length - 2] ?? null
    if (!fresh) return
    // the first measured answer of the chat only primes the tracker
    if (lastMeasuredId.current === null) {
      lastMeasuredId.current = fresh.id
      return
    }
    if (fresh.id === lastMeasuredId.current) return
    lastMeasuredId.current = fresh.id
    // the reset is the hard event: the warm old cache against the
    // cold new one, or the drop crossing the jump
    const reset =
      prev != null &&
      prev.tokensCached > 0 &&
      (fresh.tokensCached === 0 || prev.tokensCached - fresh.tokensCached >= CACHE_RESET_JUMP)
    // the flag rides the latest pair: the next answer re-derives it
    setCacheReset(reset)
  }, [history])

  return cacheReset
}
