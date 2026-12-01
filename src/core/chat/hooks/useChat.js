/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['hooks', 'states']
 * INFO: Chat read: the history mount load, the chat row and the page gate.
 */
import { useMemo, useState } from 'react'
import { useSelector } from 'react-redux'

import { useEffectSingle } from '../../../hooks'
import store from '../../store'
import { chatStateSet } from '../store'
import { ChatTauri } from '../tauri'

export function useChat({ chatId } = {}) {
  const chat = useSelector(s => (s.chat.historyChatId === chatId ? s.chat.chat : null))
  const statsRaw = useSelector(s => (s.chat.historyChatId === chatId ? s.chat.stats : null))
  const historyChatId = useSelector(s => s.chat.historyChatId)
  const historyRaw = useSelector(s => (s.chat.historyChatId === chatId ? s.chat.history : null))
  const [error, setError] = useState(null)

  useEffectSingle({
    keys: [chatId],
    enabled: Boolean(chatId) && historyChatId !== chatId,
    callback: async () => {
      setError(null)
      try {
        const state = await ChatTauri.getHistory(chatId)
        store.dispatch(chatStateSet(state))
      } catch (err) {
        setError(String(err))
      }
    },
  })

  // input + cached: the measured context of one call — the provider
  // reports the uncached part and the cache hits separately
  const history = useMemo(
    () =>
      historyRaw?.map(message => ({
        ...message,
        tokensFullInput: (message.tokensInput ?? 0) + (message.tokensCached ?? 0),
      })) ?? null,
    [historyRaw]
  )
  // the full output: the answers plus the artifacts the model
  // generated in the chat — translate, summary, compress
  const stats = useMemo(() => {
    if (!statsRaw) return null
    return {
      ...statsRaw,
      tokensFullInput: (statsRaw.tokensInput ?? 0) + (statsRaw.tokensCached ?? 0),
      tokensFullOutput:
        statsRaw.tokensOutput +
        statsRaw.tokensTranslate +
        statsRaw.tokensSummary +
        statsRaw.tokensCompress,
    }
  }, [statsRaw])

  return {
    chat,
    stats,
    history,
    error,
    ready: history !== null,
  }
}
