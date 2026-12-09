/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components', 'hooks']
 * INFO: Groups chat settings section: the group list with drag reorder.
 */
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Stack } from '@mui/material'

import { GroupChatCard } from './elements/GroupChatCard'
import { DashedButton } from '../components/buttons'
import { PageHeader } from '../components/views'
import { OutletLayout } from '../../layouts'
import { AppRoutes } from '../../constants'
import { AppNav } from '../../utils'
import { useDragReorder } from '../../hooks'
import { GroupsChatMethod, UiMethod, useGroupsChat, useModels } from '../../core'

export function GroupsChatPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { groupsChat, ready, error } = useGroupsChat()
  const { models, error: modelsError } = useModels()

  // any resource failed: the error paints over the loader
  const failure = error ?? modelsError
  // the drag holds a local order, the drop commits it in one command
  const reorder = useDragReorder({
    items: groupsChat,
    onCommit: ids =>
      GroupsChatMethod.setGroupChatPositions(ids).catch(err => {
        UiMethod.showErrorMessage(String(err))
        throw err
      }),
  })

  return (
    <OutletLayout ready={ready} error={failure}>
      <Stack spacing={2}>
        <PageHeader title={t('settings.t_groups_chat')} subtitle={t('groups_chat.t_subtitle')} />
        <DashedButton onClick={() => AppNav.open(navigate, AppRoutes.groupChatAdd())}>
          {t('groups_chat.t_add')}
        </DashedButton>
        <Stack spacing={2} ref={reorder.containerRef}>
          {(reorder.ordered ?? []).map((group, index) => (
            <GroupChatCard
              key={`group-chat-${group.id}`}
              groupChat={group}
              model={models?.find(model => model.id === group.modelId)}
              handleProps={reorder.handleProps(index)}
              dragging={reorder.dragging}
              itemStyle={reorder.itemStyle(index)}
              onConfigure={() => AppNav.open(navigate, AppRoutes.groupChat(group.id))}
            />
          ))}
        </Stack>
      </Stack>
    </OutletLayout>
  )
}
