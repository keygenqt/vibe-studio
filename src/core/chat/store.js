/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['states']
 * INFO: The chat block copy: draft, chat row, message history.
 */
import { createSlice } from '@reduxjs/toolkit'

// the identity of one draft attachment: the direct file path or the
// clipboard image bytes
const attachmentKey = item => (item.kind === 'file' ? `file:${item.path}` : `image:${item.png}`)

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    draft: '',
    chatAttachments: {},
    // the epoch of the last finished send per chat: the idle counter
    // reads it, the map survives the route away
    idleSince: {},
    chat: null,
    history: null,
    historyChatId: null,
    stats: null,
    stream: null,
    translateStream: null,
  },
  reducers: {
    chatDraftSet: (state, action) => {
      state.draft = action.payload
    },
    chatAttachmentsAdd: (state, action) => {
      const { chatId, items } = action.payload
      const known = new Set((state.chatAttachments[chatId] ?? []).map(attachmentKey))
      const fresh = items.filter(item => {
        const key = attachmentKey(item)
        if (known.has(key)) return false
        known.add(key)
        return true
      })
      if (fresh.length > 0) {
        state.chatAttachments[chatId] = [...(state.chatAttachments[chatId] ?? []), ...fresh]
      }
    },
    chatAttachmentsRemove: (state, action) => {
      const { chatId, item } = action.payload
      state.chatAttachments[chatId] = (state.chatAttachments[chatId] ?? []).filter(
        current => attachmentKey(current) !== attachmentKey(item)
      )
    },
    chatAttachmentsClearChat: (state, action) => {
      state.chatAttachments[action.payload.chatId] = []
    },
    chatAttachmentsClearAll: state => {
      state.chatAttachments = {}
    },
    chatStateSet: (state, action) => {
      state.chat = action.payload.chat
      state.history = action.payload.history
      state.historyChatId = action.payload.chat?.id ?? null
      state.stats = action.payload.stats
      // a snapshot without an in-flight message closes the stream of this chat
      if (
        state.stream &&
        state.stream.chatId === state.historyChatId &&
        !state.history?.some(message => message.status === 'progress')
      ) {
        state.stream = null
      }
      // a snapshot with the stored translation closes the translation
      // stream of that message — the column is the completion marker
      if (
        state.translateStream &&
        state.history?.some(
          message => message.id === state.translateStream.messageId && message.translate != null
        )
      ) {
        state.translateStream = null
      }
    },
    chatHistorySet: (state, action) => {
      state.history = action.payload.history
      state.historyChatId = action.payload.chatId
    },
    // seq marks the newest send: stale deltas and completions change nothing
    chatStreamStart: (state, action) => {
      // the send gesture clears the idle counter at once
      delete state.idleSince[action.payload.chatId]
      state.stream = {
        seq: action.payload.seq,
        chatId: action.payload.chatId,
        thinking: '',
        text: '',
      }
    },
    // each chunk is a whole snapshot: the copy replaces, never accumulates
    chatStreamAppend: (state, action) => {
      const { seq, chatId, kind, text } = action.payload
      if (state.stream && state.stream.seq > seq) return
      if (state.stream === null || state.stream.seq !== seq) {
        state.stream = { seq, chatId, thinking: '', text: '' }
      }
      state.stream[kind] = text
    },
    chatStreamFinal: (state, action) => {
      if (state.stream && state.stream.seq <= action.payload) {
        state.stream = null
      }
    },
    // the finished send stamps the moment: set by the stream lifecycle,
    // not by a mounted component — the route away cannot lose it
    chatIdleSince: (state, action) => {
      state.idleSince[action.payload.chatId] = action.payload.at
    },
    // seq marks the newest translation: stale deltas and completions change nothing
    chatTranslateStart: (state, action) => {
      state.translateStream = {
        seq: action.payload.seq,
        messageId: action.payload.messageId,
        text: '',
      }
    },
    // each chunk is a whole snapshot: the copy replaces, never accumulates
    chatTranslateAppend: (state, action) => {
      const { seq, messageId, text } = action.payload
      if (state.translateStream && state.translateStream.seq > seq) return
      if (state.translateStream === null || state.translateStream.seq !== seq) {
        state.translateStream = { seq, messageId, text: '' }
      }
      state.translateStream.text = text
    },
    chatTranslateFinal: (state, action) => {
      if (state.translateStream && state.translateStream.seq <= action.payload) {
        state.translateStream = null
      }
    },
  },
})

export const {
  chatDraftSet,
  chatAttachmentsAdd,
  chatAttachmentsRemove,
  chatAttachmentsClearChat,
  chatAttachmentsClearAll,
  chatStateSet,
  chatHistorySet,
  chatStreamStart,
  chatStreamAppend,
  chatStreamFinal,
  chatIdleSince,
  chatTranslateStart,
  chatTranslateAppend,
  chatTranslateFinal,
} = chatSlice.actions
export default chatSlice.reducer
