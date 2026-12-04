/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['hooks', 'states']
 * INFO: Composer read: the draft and its attachments.
 */
import { useSelector } from 'react-redux'

// the stable empty list: the `??` fallback inside the selector must
// not hand out a fresh reference on every dispatch
const EMPTY = []

export function useComposer({ chatId } = {}) {
  const draft = useSelector(s => s.chat.draft)
  const chatAttachments = useSelector(s => s.chat.chatAttachments[chatId] ?? EMPTY)

  return {
    draft,
    chatAttachments,
  }
}
