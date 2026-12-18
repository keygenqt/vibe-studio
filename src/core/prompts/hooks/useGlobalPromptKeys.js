/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['hooks', 'states']
 * INFO: Global prompt keys read: the static catalog query for the forms.
 */
import { useState } from 'react'

import { useEffectSingle } from '../../../hooks'
import { PromptsTauri } from '../tauri'

export function useGlobalPromptKeys() {
  const [keys, setKeys] = useState(null)
  const [error, setError] = useState(null)

  useEffectSingle({
    enabled: keys === null,
    callback: async () => {
      setError(null)
      try {
        setKeys(await PromptsTauri.getGlobalPromptKeys())
      } catch (err) {
        setError(String(err))
      }
    },
  })

  return {
    keys,
    error,
    ready: keys !== null,
  }
}
