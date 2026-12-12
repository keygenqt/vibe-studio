/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['states']
 * INFO: Prompts writes: the Tauri commands; the fresh state lands through the block event.
 */
import { PromptsTauri } from './tauri'

export const PromptsMethod = {
  savePrompt: function (prompt) {
    return PromptsTauri.savePrompt(prompt)
  },
  deletePrompt: function (id) {
    return PromptsTauri.deletePrompt(id)
  },
  setPromptPositions: function (ids) {
    return PromptsTauri.setPromptPositions(ids)
  },
}
