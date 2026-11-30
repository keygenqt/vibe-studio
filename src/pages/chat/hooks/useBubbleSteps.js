/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['hooks']
 * INFO: Bubble step hook: the chat edge flags and the walk by bubbles.
 */
import * as React from 'react'

import { scrollStep } from '../../../init'

export function useBubbleSteps(scrollKey, ready, offset = 16) {
  // the edge flags: up needs content above, down needs a step below —
  // the last bubble's head further than the offset from the top
  const [flags, setFlags] = React.useState({ up: false, down: false })

  React.useEffect(() => {
    if (!ready) return
    const container = document.querySelector(`[data-scroll-key="${scrollKey}"]`)
    if (!container) return
    const publish = () => {
      const bubbles = container.querySelectorAll('[data-bubble]')
      const rect = container.getBoundingClientRect()
      // the flip sits 8px below the landing line: the landed last
      // bubble (lastTop = 8) rests inside the dead band, not on it
      const lastTop = bubbles.length
        ? bubbles[bubbles.length - 1].getBoundingClientRect().top - rect.top
        : -1
      const next = {
        up: container.scrollTop > 0,
        down:
          container.scrollHeight - container.scrollTop - container.clientHeight > offset &&
          lastTop > offset,
      }
      setFlags(prev => (prev.up === next.up && prev.down === next.down ? prev : next))
    }
    publish()
    container.addEventListener('scroll', publish, { passive: true })
    return () => container.removeEventListener('scroll', publish)
  }, [scrollKey, ready, offset])

  return {
    canStepUp: flags.up,
    canStepDown: flags.down,
    stepUp: () => scrollStep(scrollKey, 'up'),
    stepDown: () => scrollStep(scrollKey, 'down'),
  }
}
