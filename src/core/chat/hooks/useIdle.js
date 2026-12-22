/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['chat']
 * INFO: The chat idle-since read.
 */
import { useSelector } from 'react-redux'

export function useIdle(chatId) {
  // the unknown chat has no stamp: undefined folds into null
  const idleSince = useSelector(s => s.chat.idleSince[chatId] ?? null)

  return { idleSince }
}
