/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['states']
 * INFO: Chat writes: composer mutations, streams and translation.
 */
import store from '../store'
import {
  chatAttachmentsAdd,
  chatAttachmentsClearAll,
  chatAttachmentsClearChat,
  chatAttachmentsRemove,
  chatDraftSet,
  chatHistorySet,
  chatStreamAppend,
  chatStreamFinal,
  chatStreamStart,
  chatTranslateAppend,
  chatTranslateFinal,
  chatTranslateStart,
} from './store'
import { ChatTauri } from './tauri'

let streamSeq = 0
let translateSeq = 0

// the stream commits at most this often: each chunk is a whole snapshot,
// the newest per kind wins — the markdown reparse cost drops with the rate
const STREAM_COMMIT_INTERVAL = 100

// the coalescer of one chat stream generation: `push` holds a chunk,
// `flush` paints the held snapshots — a stale generation drops them
const streamCoalescer = (seq, chatId) => {
  let timer = null
  let pending = null
  const flush = () => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    if (pending === null) return
    const snapshot = pending
    pending = null
    // the slot must still hold this generation: a newer send of the
    // chat or the block event closing the copy drops the held frame
    if (store.getState().chat.streams[chatId]?.seq !== seq) return
    Object.entries(snapshot).forEach(([kind, text]) =>
      store.dispatch(chatStreamAppend({ seq, chatId, kind, text }))
    )
  }
  const push = chunk => {
    pending = { ...pending, [chunk.kind]: chunk.text }
    if (timer === null) timer = setTimeout(flush, STREAM_COMMIT_INTERVAL)
  }
  // the success drop: the block event closes the stream — the held
  // snapshot must not resurrect it from the pending timer
  const drop = () => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    pending = null
  }
  return { push, flush, drop }
}

// the newest generation of the chat wins: stale streams paint and
// reset nothing
const runStream = async (chatId, invoke) => {
  const seq = ++streamSeq
  // the gesture stamps the idle base: the counter counts the cache age
  // from the request moment, through the stream and the idle after it
  store.dispatch(chatStreamStart({ seq, chatId, at: Date.now() }))
  const { push, flush, drop } = streamCoalescer(seq, chatId)
  // the settle seals the generation: a chunk the IPC delivers after
  // the response must not resurrect the closed stream
  let done = false
  // the answer phase flips the bubble once per stream: when the text
  // begins, the thinking view of the live row gives way — the fresh
  // state rides the command's own event
  let sawText = false
  try {
    await invoke(chunk => {
      // the chat's slot must hold this generation: a newer send of
      // the chat or the block event closing the copy drops the chunk
      if (done || store.getState().chat.streams[chatId]?.seq !== seq) return
      push(chunk)
      if (chunk.kind === 'text' && !sawText) {
        sawText = true
        const { history, historyChatId } = store.getState().chat
        const row =
          historyChatId === chatId
            ? (history ?? []).findLast(item => item.status === 'progress')
            : null
        if (row?.showType === 'thinking') {
          ChatTauri.setMessageShowType(chatId, row.id, 'text').catch(console.error)
        }
      }
    })
    // the success closes by the block event: the final text rides it,
    // no empty frame; the held snapshot dies together with its timer
    drop()
  } catch (err) {
    // the failed path may carry no event: the tail paints and the
    // stream closes here
    if (store.getState().chat.streams[chatId]?.seq === seq) {
      flush()
      store.dispatch(chatStreamFinal({ chatId, seq }))
    }
    throw err
  } finally {
    done = true
  }
}

// the translation generation: only text chunks land in its own slice
const runTranslate = async (messageId, invoke) => {
  const seq = ++translateSeq
  store.dispatch(chatTranslateStart({ seq, messageId }))
  // the settle seals the generation: a chunk the IPC delivers after
  // the response must not resurrect the closed stream
  let done = false
  try {
    const state = await invoke(chunk => {
      if (done || seq !== translateSeq || chunk.kind !== 'text') return
      // the block event may close the copy mid-flight: a late chunk
      // must not resurrect it
      if (store.getState().chat.translateStream?.seq !== seq) return
      store.dispatch(chatTranslateAppend({ seq, messageId, text: chunk.text }))
    })
    // the stored column closes by the event — no placeholder frame;
    // a skipped write expects no marker: the copy closes here
    const stored = (state?.history ?? []).some(
      message => message.id === messageId && message.translate != null
    )
    if (!stored && seq === translateSeq) {
      store.dispatch(chatTranslateFinal(seq))
    }
  } catch (err) {
    // the failed path writes nothing and carries no marker: the
    // copy closes here
    if (seq === translateSeq) {
      store.dispatch(chatTranslateFinal(seq))
    }
    throw err
  } finally {
    done = true
  }
}

export const ChatMethod = {
  setDraft: function (value) {
    store.dispatch(chatDraftSet(value))
  },
  addAttachments: function (chatId, items) {
    store.dispatch(chatAttachmentsAdd({ chatId, items }))
  },
  removeAttachment: function (chatId, item) {
    store.dispatch(chatAttachmentsRemove({ chatId, item }))
  },
  clearAttachments: function (chatId) {
    store.dispatch(chatAttachmentsClearChat({ chatId }))
  },
  clearAllAttachments: function () {
    store.dispatch(chatAttachmentsClearAll())
  },
  clearHistory: function () {
    store.dispatch(chatHistorySet({ chatId: null, history: null }))
  },
  sendMessage: async function (chatId, text, translate, expandLinks, attachments) {
    // the composer copy clears at the send gesture — instant UI; the
    // block event confirms the stored message
    store.dispatch(chatDraftSet(''))
    store.dispatch(chatAttachmentsClearChat({ chatId }))
    await runStream(chatId, onDelta =>
      ChatTauri.sendMessage(chatId, text, translate, expandLinks, attachments, onDelta)
    )
  },
  cancelSend: function (chatId) {
    return ChatTauri.cancelSend(chatId)
  },
  setMessageShowType: function (chatId, messageId, showType) {
    return ChatTauri.setMessageShowType(chatId, messageId, showType)
  },
  deleteMessage: function (chatId, messageId) {
    return ChatTauri.deleteMessage(chatId, messageId)
  },
  copyMessage: function (chatId, messageId) {
    return ChatTauri.copyMessage(chatId, messageId)
  },
  downloadMessage: function (chatId, messageId) {
    return ChatTauri.downloadMessage(chatId, messageId)
  },
  emitMetaAction: function (chatId, messageId, codeId, action) {
    return ChatTauri.emitMetaAction(chatId, messageId, codeId, action)
  },
  openAttachment: function (attachmentId) {
    return ChatTauri.openAttachment(attachmentId)
  },
  setMessageCollapsed: function (chatId, messageId, collapsed) {
    return ChatTauri.setMessageCollapsed(chatId, messageId, collapsed)
  },
  resendMessage: async function (chatId, messageId) {
    await runStream(chatId, onDelta => ChatTauri.resendMessage(chatId, messageId, onDelta))
  },
  translateMessage: async function (chatId, messageId) {
    await runTranslate(messageId, onDelta => ChatTauri.translateMessage(chatId, messageId, onDelta))
  },
  compressMessage: async function (chatId, useTaskModel) {
    await runStream(chatId, onDelta => ChatTauri.compressMessage(chatId, useTaskModel, onDelta))
  },
}
