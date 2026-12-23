/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['chat', 'groups_chat']
 * INFO: The no-chat placeholder of the chat area.
 */
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Box, Button, Stack, Typography } from '@mui/material'
import Add from '@mui/icons-material/Add'
import ChatBubbleOutline from '@mui/icons-material/ChatBubbleOutline'

import { AppRoutes } from '../../constants'
import { AppNav } from '../../utils'
import { GroupsChatMethod, UiMethod, useGroupsChat, useHistory } from '../../core'

export function ChatEmptyPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { groupsChat } = useGroupsChat()
  const { history } = useHistory()
  // the same active group as the sidebar: the persisted selection with
  // the first-group fallback — the new chat lands in it
  const activeId =
    history?.find(item => item.currentIsActive)?.groupChatId ?? groupsChat?.[0]?.id ?? null

  const onAdd = () => {
    if (activeId === null) return
    GroupsChatMethod.saveChat({ id: null, name: '', groupChatId: activeId })
      .then(chat => {
        if (chat?.id) AppNav.open(navigate, AppRoutes.chat(chat.id))
      })
      .catch(err => UiMethod.showErrorMessage(String(err)))
  }

  return (
    // the same paper card as the sidebar: white, rounded, full area
    <Box height={1} sx={{ backgroundColor: 'background.paper', borderRadius: 2 }}>
      <Stack height={1} spacing={2} sx={{ justifyContent: 'center', alignItems: 'center' }}>
        <ChatBubbleOutline sx={{ fontSize: 48, color: 'text.secondary' }} />
        {activeId !== null ? (
          <>
            <Typography variant={'h6'} color={'text.primary'}>
              {t('chat_empty.t_create_chat')}
            </Typography>
            <Button variant={'outlined'} startIcon={<Add color="primary.main" />} onClick={onAdd}>
              {t('main.t_add_chat')}
            </Button>
          </>
        ) : (
          <Typography variant={'h6'} color={'text.primary'}>
            {t('chat_empty.t_empty_chat')}
          </Typography>
        )}
      </Stack>
    </Box>
  )
}
