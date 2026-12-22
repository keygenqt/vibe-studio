/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['app']
 * INFO: The app copy: facts and readiness.
 */
import { createSlice } from '@reduxjs/toolkit'

const appSlice = createSlice({
  name: 'app',
  initialState: {
    version: null,
    isDebug: false,
    os: null,
    home: null,
    ready: false,
  },
  reducers: {
    appSet: (state, action) => {
      state.version = action.payload.version
      state.isDebug = action.payload.isDebug
      state.os = action.payload.os
      state.home = action.payload.home
    },
    appReadySet: state => {
      state.ready = true
    },
  },
})

export const { appSet, appReadySet } = appSlice.actions
export default appSlice.reducer
