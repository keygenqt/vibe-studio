/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['states']
 * INFO: The UI copy: pure front-end state without a Rust owner.
 */
import { createSlice } from '@reduxjs/toolkit'

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    formState: null,
    // the toast stack: one toast per text, the stamp restarts on a re-push
    messages: [],
    quick: [],
  },
  reducers: {
    formStateSet: (state, action) => {
      state.formState = action.payload
    },
    formStateClear: state => {
      state.formState = null
    },
    messagePush: (state, action) => {
      // one toast per text: the re-push bumps the stamp — the fresh
      // identity remounts the toast and restarts its timer
      const existing = state.messages.find(item => item.text === action.payload.text)
      if (existing) {
        existing.stamp = Date.now()
      } else {
        state.messages.push({ ...action.payload, stamp: Date.now() })
      }
    },
    messageClose: (state, action) => {
      state.messages = state.messages.filter(item => item.text !== action.payload)
    },
    quickSet: (state, action) => {
      state.quick = action.payload
    },
  },
})

export const { formStateSet, formStateClear, messagePush, messageClose, quickSet } = uiSlice.actions
export default uiSlice.reducer
