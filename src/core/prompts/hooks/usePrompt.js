/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['hooks', 'states']
 * INFO: Prompt read: the routed row load and the copy for render.
 */
import { useState } from 'react'
import { useSelector } from 'react-redux'

import { useEffectSingle } from '../../../hooks'
import store from '../../store'
import { promptSet } from '../store'
import { PromptsTauri } from '../tauri'

export function usePrompt(id) {
  const prompt = useSelector(s => s.prompts.prompt[id] ?? null)
  const [error, setError] = useState(null)

  useEffectSingle({
    keys: [id],
    enabled: Boolean(id) && !prompt,
    callback: async () => {
      setError(null)
      try {
        const value = await PromptsTauri.getPrompt(id)
        store.dispatch(promptSet(value))
      } catch (err) {
        setError(String(err))
      }
    },
  })

  return {
    prompt,
    error,
    ready: id ? prompt !== null : true,
  }
}
