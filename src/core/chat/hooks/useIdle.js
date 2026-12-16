/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['states']
 * INFO: Idle read: the epoch of the last finished send of the routed chat.
 */
import { useSelector } from 'react-redux'

export function useIdle(chatId) {
  // the unknown chat has no stamp: undefined folds into null
  const idleSince = useSelector(s => s.chat.idleSince[chatId] ?? null)

  return { idleSince }
}
