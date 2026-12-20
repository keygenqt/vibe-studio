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

// the whole payload lands in the copy: the routed chat row, stats
// and history; the runs the fresh history reports finished close —
// the progress row is the live marker
const applyChatState = (state, payload) => {
  state.chat = payload.chat
  state.history = payload.history
  state.historyChatId = payload.chat?.id ?? null
  state.stats = payload.stats
  const chatId = payload.chat?.id ?? null
  if (
    chatId !== null &&
    state.streams[chatId] &&
    !payload.history?.some(message => message.status === 'progress')
  ) {
    delete state.streams[chatId]
  }
  // a snapshot with the stored translation closes the translation
  // stream of that message — the column is the completion marker
  if (
    state.translateStream &&
    payload.history?.some(
      message => message.id === state.translateStream.messageId && message.translate != null
    )
  ) {
    state.translateStream = null
  }
}

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    draft: '',
    chatAttachments: {},
    // the epoch of the last send gesture per chat: the idle counter
    // reads it — the cache age counts from the request, not the final
    idleSince: {},
    chat: null,
    history: null,
    historyChatId: null,
    stats: null,
    // the live streams by chat id: parallel chats stream at once,
    // each slot carries its own generation
    streams: {},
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
    // the load path: the answer of the routed chat's own command
    chatStateSet: (state, action) => {
      applyChatState(state, action.payload)
    },
    // the event path: a foreign chat's event leaves the copy alone —
    // the open chat keeps its loaded state — but still closes the
    // runs the event's fresh history reports finished
    chatEventSet: (state, action) => {
      const payload = action.payload
      if ((payload.chat?.id ?? null) === state.historyChatId) {
        applyChatState(state, payload)
        return
      }
      const chatId = payload.chat?.id ?? null
      if (
        chatId !== null &&
        state.streams[chatId] &&
        !payload.history?.some(message => message.status === 'progress')
      ) {
        delete state.streams[chatId]
      }
      // the translation column marker: the message may live in the
      // event's chat — the write closes the run wherever it is
      if (
        state.translateStream &&
        payload.history?.some(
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
    // seq marks the newest send of the chat: stale deltas and
    // completions change nothing
    chatStreamStart: (state, action) => {
      // the send gesture stamps the idle base at once: the counter
      // restarts from the request moment, the stream keeps it ticking
      state.idleSince[action.payload.chatId] = action.payload.at
      state.streams[action.payload.chatId] = {
        seq: action.payload.seq,
        thinking: '',
        text: '',
      }
    },
    // each chunk is a whole snapshot: the copy replaces, never accumulates
    chatStreamAppend: (state, action) => {
      const { seq, chatId, kind, text } = action.payload
      const stream = state.streams[chatId]
      if (stream && stream.seq > seq) return
      if (!stream || stream.seq !== seq) {
        state.streams[chatId] = { seq, thinking: '', text: '' }
      }
      state.streams[chatId][kind] = text
    },
    chatStreamFinal: (state, action) => {
      const { chatId, seq } = action.payload
      const stream = state.streams[chatId]
      if (stream && stream.seq <= seq) {
        delete state.streams[chatId]
      }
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
  chatEventSet,
  chatHistorySet,
  chatStreamStart,
  chatStreamAppend,
  chatStreamFinal,
  chatTranslateStart,
  chatTranslateAppend,
  chatTranslateFinal,
} = chatSlice.actions
export default chatSlice.reducer
