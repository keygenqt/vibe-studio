/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['chat']
 * INFO: The chat stream read.
 */
import { useSelector } from 'react-redux'

export function useStream(chatId) {
  const stream = useSelector(s => s.chat.streams[chatId] ?? null)

  return {
    stream,
    streaming: stream !== null,
  }
}
