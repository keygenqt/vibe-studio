/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['states']
 * INFO: UI read: the toast stack of the shell.
 */
import { useSelector } from 'react-redux'

export function useMessages() {
  const messages = useSelector(s => s.ui.messages)

  return {
    messages,
  }
}
