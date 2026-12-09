/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['states']
 * INFO: UI writes: pure front-end flags without a Rust round trip.
 */
import store from '../store'
import { formStateClear, formStateSet, messageClose, messagePush, quickSet } from './store'

export const UiMethod = {
  setFormState: function (value) {
    store.dispatch(formStateSet(value))
  },
  clearFormState: function () {
    store.dispatch(formStateClear())
  },
  showErrorMessage: function (value) {
    store.dispatch(messagePush({ severity: 'error', text: value }))
  },
  showSuccessMessage: function (value) {
    store.dispatch(messagePush({ severity: 'success', text: value }))
  },
  showInfoMessage: function (value) {
    store.dispatch(messagePush({ severity: 'info', text: value }))
  },
  closeMessage: function (text) {
    store.dispatch(messageClose(text))
  },
  setQuick: function (value) {
    store.dispatch(quickSet(value))
  },
}
