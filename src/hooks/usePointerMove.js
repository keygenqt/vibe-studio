/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['chat', 'groups_chat', 'prompts', 'providers', 'settings']
 * INFO: The native pointermove subscription.
 */
import * as React from 'react'

export function usePointerMove({ target, enabled = true, onEvent }) {
  const callback = React.useRef(onEvent)

  React.useEffect(() => {
    callback.current = onEvent
  }, [onEvent])

  React.useEffect(() => {
    const element = target?.current ?? target
    if (!enabled || !element) return

    const listener = event => callback.current(event)
    element.addEventListener('pointermove', listener)
    return () => element.removeEventListener('pointermove', listener)
  }, [target, enabled])
}
