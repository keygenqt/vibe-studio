/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['global']
 * INFO: The toast stack read.
 */
import { useSelector } from 'react-redux'

export function useMessages() {
  const messages = useSelector(s => s.ui.messages)

  return {
    messages,
  }
}
