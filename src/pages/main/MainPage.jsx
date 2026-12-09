/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components', 'hooks']
 * INFO: The chat shell: group sidebar, chat area, composer.
 */
import * as React from 'react'
import { Outlet, useLocation, useNavigate, useParams } from 'react-router'
import { Box } from '@mui/material'
import { useTranslation } from 'react-i18next'
import ViewSidebar from '@mui/icons-material/ViewSidebar'
import Settings from '@mui/icons-material/Settings'

import {
  GroupsChatMethod,
  UiMethod,
  useChats,
  useGroupsChat,
  useHistory,
  useModels,
  useWorkspace,
  WorkspaceMethod,
} from '../../core'
import { AppRoutes } from '../../constants'
import { PanelLayout } from '../../layouts'
import { TooltipIconButton } from '../components/buttons'
import { AppNav } from '../../utils'

import { NoModelView } from './elements/NoModelView'
import { SidebarTitle } from './elements/SidebarTitle'
import { SidebarView } from './elements/SidebarView'

export function MainPage() {
  const workspace = useWorkspace()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { groupsChat } = useGroupsChat()
  const { chats } = useChats()
  const { history } = useHistory()
  const { models } = useModels()

  // the sidebar highlight is the persisted selection, not the route:
  // it lands together with the chat it belongs to — one paint
  const activeChatId = history?.find(item => item.currentIsActive)?.currentActiveChatId || null

  // the active group is the persisted selection; until the user picks
  // one it falls back to the first group — highlight only, no write
  const activeId =
    history?.find(item => item.currentIsActive)?.groupChatId ?? groupsChat?.[0]?.id ?? null
  const { chatId } = useParams()
  // a group's model may be unset or stale after a sync: the id is set
  // but resolves to nothing in the live catalog
  const modelMissing = group =>
    group !== null && models !== null && !models.some(model => model.id === group.modelId)
  const activeGroup = (groupsChat ?? []).find(item => item.id === activeId) ?? null
  const activeModelMissing = modelMissing(activeGroup)
  // the content gate follows the route: the selection flips through the
  // block event before the navigate lands — the routed chat's group
  // keeps the placeholder until the route catches up
  const routedGroup =
    chatId != null ? ((chats ?? []).find(item => item.id === Number(chatId)) ?? null) : null
  const gateGroup =
    routedGroup !== null
      ? ((groupsChat ?? []).find(item => item.id === routedGroup.groupChatId) ?? null)
      : activeGroup
  const gateModelMissing = modelMissing(gateGroup)

  // the rail toggle persists the collapsed flag of the sidebar
  const toggleSidebar = () =>
    WorkspaceMethod.save({ sideBarCollapsed: !workspace.sideBarCollapsed })

  // restore the persisted chat once: the route always starts at '/'
  // and the journal is empty on a fresh window
  React.useEffect(() => {
    if (!groupsChat || !history || !chats) return
    if (pathname !== AppRoutes.main()) return
    const active = history.find(item => item.currentIsActive)
    const restoredId = active?.currentActiveChatId
    if (!restoredId || !chats.some(chat => chat.id === restoredId)) return
    AppNav.open(navigate, AppRoutes.chat(restoredId))
  }, [groupsChat, history, chats])

  return (
    <PanelLayout
      railActions={
        <>
          <TooltipIconButton title={t('main.t_sidebar')} onClick={toggleSidebar}>
            <ViewSidebar />
          </TooltipIconButton>
        </>
      }
      railFooter={
        <TooltipIconButton
          title={t('main.t_settings')}
          onClick={() => AppNav.open(navigate, AppRoutes.settings())}
        >
          <Settings />
        </TooltipIconButton>
      }
      sidebarReady={groupsChat !== null}
      scrollSidebarKey={'main.nav'}
      scrollContent={false}
      sidebarTitle={
        <SidebarTitle
          canAdd={groupsChat !== null && groupsChat.length > 0 && !activeModelMissing}
          onAdd={() => {
            if (activeId === null) return
            GroupsChatMethod.saveChat({ id: null, name: '', groupChatId: activeId })
              .then(chat => {
                if (chat?.id) AppNav.open(navigate, AppRoutes.chat(chat.id))
              })
              .catch(err => UiMethod.showErrorMessage(String(err)))
          }}
        />
      }
      sidebarView={
        <SidebarView
          groupsChat={groupsChat}
          chats={chats}
          models={models}
          history={history}
          activeId={activeId}
          onActivate={groupId =>
            GroupsChatMethod.selectGroupChat(groupId, null)
              .then(state => {
                const selectedId = state.history.find(
                  item => item.currentIsActive
                )?.currentActiveChatId
                if (selectedId) {
                  AppNav.open(navigate, AppRoutes.chat(selectedId))
                } else {
                  AppNav.open(navigate, AppRoutes.main())
                }
              })
              .catch(err => UiMethod.showErrorMessage(String(err)))
          }
          activeChatId={activeChatId}
          onActivateChat={(groupId, chatId) => {
            GroupsChatMethod.selectGroupChat(groupId, chatId).catch(err =>
              UiMethod.showErrorMessage(String(err))
            )
            AppNav.open(navigate, AppRoutes.chat(chatId))
          }}
        />
      }
    >
      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        {gateModelMissing ? <NoModelView groupId={gateGroup.id} /> : <Outlet />}
      </Box>
    </PanelLayout>
  )
}
