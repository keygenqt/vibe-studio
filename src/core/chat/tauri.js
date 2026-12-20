/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['states']
 * INFO: Chat Tauri commands, stream channels and its state event channel.
 */
import { Channel, invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'

import store from '../store'
import { chatEventSet } from './store'

const streamChannel = callback => {
  const channel = new Channel()
  channel.onmessage = callback
  return channel
}

export const ChatTauri = {
  getHistory: async function (chatId) {
    return invoke('chat_get_history', { chatId })
  },
  sendMessage: async function (chatId, text, translate, expandLinks, attachments, onDelta) {
    return invoke('chat_send_message', {
      chatId,
      text,
      translate,
      expandLinks,
      attachments,
      onDelta: streamChannel(onDelta),
    })
  },
  cancelSend: async function (chatId) {
    return invoke('chat_cancel_send', { chatId })
  },
  setMessageShowType: async function (chatId, messageId, showType) {
    return invoke('chat_set_message_show_type', { chatId, messageId, showType })
  },
  deleteMessage: async function (chatId, messageId) {
    return invoke('chat_delete_message', { chatId, messageId })
  },
  copyMessage: async function (chatId, messageId) {
    return invoke('chat_copy_message', { chatId, messageId })
  },
  downloadMessage: async function (chatId, messageId) {
    return invoke('chat_download_message', { chatId, messageId })
  },
  emitMetaAction: async function (chatId, messageId, codeId, action) {
    return invoke('chat_emit_meta_action', { chatId, messageId, codeId, action })
  },
  openAttachment: async function (attachmentId) {
    return invoke('chat_open_attachment', { attachmentId })
  },
  setMessageCollapsed: async function (chatId, messageId, collapsed) {
    return invoke('chat_set_message_collapsed', { chatId, messageId, collapsed })
  },
  resendMessage: async function (chatId, messageId, onDelta) {
    return invoke('chat_resend_message', {
      chatId,
      messageId,
      onDelta: streamChannel(onDelta),
    })
  },
  translateMessage: async function (chatId, messageId, onDelta) {
    return invoke('chat_translate_message', {
      chatId,
      messageId,
      onDelta: streamChannel(onDelta),
    })
  },
  compressMessage: async function (chatId, useTaskModel, onDelta) {
    return invoke('chat_compress_message', {
      chatId,
      useTaskModel,
      onDelta: streamChannel(onDelta),
    })
  },
  onState: async function () {
    return listen('event-chat', event => {
      // the fresh block state assembled by Rust: the chat row, stats and history;
      // the reducer keeps the foreign chat's event off the open copy
      if (event.payload.key === 'chat-update') {
        store.dispatch(chatEventSet(event.payload.value))
      }
    })
  },
}
