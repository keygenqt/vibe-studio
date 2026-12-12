/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['states']
 * INFO: The prompts block copy: the collection and the rows.
 */
import { createSlice } from '@reduxjs/toolkit'

const promptsSlice = createSlice({
  name: 'prompts',
  initialState: {
    prompts: null,
    prompt: {},
  },
  reducers: {
    promptsStateSet: (state, action) => {
      Object.assign(state, action.payload)
      state.prompt = Object.fromEntries(
        (state.prompts ?? []).filter(row => state.prompt[row.id]).map(row => [row.id, row])
      )
    },
    promptsSet: (state, action) => {
      state.prompts = action.payload
    },
    promptSet: (state, action) => {
      state.prompt[action.payload.id] = action.payload
    },
  },
})

export const { promptsStateSet, promptsSet, promptSet } = promptsSlice.actions
export default promptsSlice.reducer
