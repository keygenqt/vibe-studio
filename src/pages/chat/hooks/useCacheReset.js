/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['hooks', 'states']
 * INFO: Cache reset read: the fresh answer's cache collapse as a flash flag.
 */
import * as React from 'react'

import {
  CACHE_RESET_FACTOR,
  CACHE_RESET_FLASH_MS,
  CACHE_RESET_MIN_CONTEXT,
} from '../../../constants'

export function useCacheReset(chatId, history) {
  const [cacheReset, setCacheReset] = React.useState(false)
  const flashTimer = React.useRef(null)
  const lastMeasuredId = React.useRef(null)

  // the fresh chat: the tracker restarts, the past is not replayed
  React.useEffect(() => {
    lastMeasuredId.current = null
  }, [chatId])

  React.useEffect(() => {
    // the last two measured answers: both cache figures reported —
    // hosts without a cache report stay silent by construction
    const measured = (history ?? []).filter(
      message =>
        message.messageType === 'assistant' &&
        message.tokensInput != null &&
        message.tokensCached != null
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
    const contextA = prev ? prev.tokensInput + prev.tokensCached : 0
    const contextB = fresh.tokensInput + fresh.tokensCached
    const reset =
      prev != null &&
      fresh.provider === prev.provider &&
      fresh.model === prev.model &&
      contextB >= CACHE_RESET_MIN_CONTEXT &&
      fresh.tokensCached < CACHE_RESET_FACTOR * Math.min(contextA, contextB)
    if (reset) {
      setCacheReset(true)
      if (flashTimer.current) clearTimeout(flashTimer.current)
      flashTimer.current = setTimeout(() => setCacheReset(false), CACHE_RESET_FLASH_MS)
    }
  }, [history])
  React.useEffect(() => () => flashTimer.current && clearTimeout(flashTimer.current), [])

  return cacheReset
}
