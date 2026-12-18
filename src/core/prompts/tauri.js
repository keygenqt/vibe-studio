/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['states']
 * INFO: Prompts Tauri commands and its state event channel.
 */
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'

import store from '../store'
import { promptsStateSet } from './store'

export const PromptsTauri = {
  getPrompts: async function () {
    return invoke('get_prompts', {})
  },
  getPrompt: async function (id) {
    return invoke('get_prompt', { id })
  },
  getGlobalPromptKeys: async function () {
    return invoke('get_global_prompt_keys', {})
  },
  savePrompt: async function (prompt) {
    return invoke('save_prompt', { prompt })
  },
  deletePrompt: async function (id) {
    return invoke('delete_prompt', { id })
  },
  setPromptPositions: async function (ids) {
    return invoke('set_prompt_positions', { ids })
  },
  onState: async function () {
    return listen('event-prompts', event => {
      // the fresh block state assembled by Rust: the whole collection
      if (event.payload.key === 'prompts-update') {
        store.dispatch(promptsStateSet(event.payload.value))
      }
    })
  },
}
