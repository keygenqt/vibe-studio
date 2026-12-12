/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['hooks', 'states']
 * INFO: Prompts read: the collection load and the copy for render.
 */
import { useState } from 'react'
import { useSelector } from 'react-redux'

import { useEffectSingle } from '../../../hooks'
import store from '../../store'
import { promptsSet } from '../store'
import { PromptsTauri } from '../tauri'

export function usePrompts() {
  const prompts = useSelector(s => s.prompts.prompts)
  const [error, setError] = useState(null)

  useEffectSingle({
    enabled: prompts === null,
    callback: async () => {
      setError(null)
      try {
        const value = await PromptsTauri.getPrompts()
        store.dispatch(promptsSet(value))
      } catch (err) {
        setError(String(err))
      }
    },
  })

  return {
    prompts,
    error,
    ready: prompts !== null,
  }
}
