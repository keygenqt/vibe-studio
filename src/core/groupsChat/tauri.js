/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['states']
 * INFO: Groups chat Tauri commands and its state event channel.
 */
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'

import store from '../store'
import { groupsChatStateSet } from './store'

export const GroupsChatTauri = {
  getGroupsChat: async function () {
    return invoke('get_groups_chat', {})
  },
  getGroupChat: async function (id) {
    return invoke('get_group_chat', { id })
  },
  saveGroupChat: async function (groupChat) {
    return invoke('save_group_chat', { groupChat })
  },
  deleteGroupChat: async function (id) {
    return invoke('delete_group_chat', { id })
  },
  clearGroupChats: async function (id) {
    return invoke('clear_group_chats', { id })
  },
  getChats: async function () {
    return invoke('get_chats', {})
  },
  saveChat: async function (chat) {
    return invoke('save_chat', { chat })
  },
  deleteChat: async function (id) {
    return invoke('delete_chat', { id })
  },
  getGroupChatHistories: async function () {
    return invoke('get_group_chat_histories', {})
  },
  setGroupChatView: async function (groupChatId, collapsedGroup, collapsedChats) {
    return invoke('set_group_chat_view', {
      groupChatId,
      collapsedGroup,
      collapsedChats,
    })
  },
  setGroupChatPositions: async function (ids) {
    return invoke('set_group_chat_positions', { ids })
  },
  selectGroupChat: async function (groupChatId, chatId) {
    return invoke('select_group_chat', { groupChatId, chatId })
  },
  chatRegenerateName: async function (chatId) {
    return invoke('chat_regenerate_name', { chatId })
  },
  chatRename: async function (chatId, name) {
    return invoke('chat_rename', { chatId, name })
  },
  onState: async function () {
    return listen('event-groups-chat', event => {
      // the fresh block state assembled by Rust: groups, chats, history
      if (event.payload.key === 'groups-chat-update') {
        store.dispatch(groupsChatStateSet(event.payload.value))
      }
    })
  },
}
