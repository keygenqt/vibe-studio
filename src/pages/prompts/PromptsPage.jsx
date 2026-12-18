/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components', 'hooks']
 * INFO: Prompts settings section: the custom list with drag reorder, the system list below.
 */
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Stack, Typography } from '@mui/material'

import { PromptCard } from './elements/PromptCard'
import { DashedButton } from '../components/buttons'
import { PageHeader } from '../components/views'
import { OutletLayout } from '../../layouts'
import { AppRoutes } from '../../constants'
import { AppNav } from '../../utils'
import { useDragReorder } from '../../hooks'
import { PromptsMethod, UiMethod, usePrompts } from '../../core'

export function PromptsPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { prompts, ready, error } = usePrompts()
  const custom = (prompts ?? []).filter(prompt => prompt.kind === 'custom')
  const global = (prompts ?? []).filter(prompt => prompt.kind === 'global')
  const system = (prompts ?? []).filter(prompt => prompt.kind === 'system')

  // the drag holds a local order, the drop commits it in one command
  const reorder = useDragReorder({
    items: custom,
    onCommit: ids =>
      PromptsMethod.setPromptPositions(ids).catch(err => {
        UiMethod.showErrorMessage(String(err))
        throw err
      }),
  })

  return (
    <OutletLayout ready={ready} error={error}>
      <Stack spacing={2}>
        <PageHeader title={t('settings.t_prompts')} subtitle={t('prompts.t_subtitle')} />
        <Stack spacing={1}>
          <DashedButton onClick={() => AppNav.open(navigate, AppRoutes.promptAdd())}>
            {t('prompts.t_add')}
          </DashedButton>
          <Stack spacing={2} ref={reorder.containerRef}>
            {(reorder.ordered ?? []).map((prompt, index) => (
              <PromptCard
                key={`prompt-${prompt.id}`}
                prompt={prompt}
                handleProps={reorder.handleProps(index)}
                dragging={reorder.dragging}
                itemStyle={reorder.itemStyle(index)}
                onConfigure={() => AppNav.open(navigate, AppRoutes.prompt(prompt.id))}
              />
            ))}
          </Stack>
        </Stack>
        <Stack spacing={1}>
          <Typography variant={'h6'} color={'text.primary'}>
            {t('prompts.t_global_title')}
          </Typography>
          <Typography variant={'body2'} color={'text.secondary'}>
            {t('prompts.t_global_description')}
          </Typography>
          {global.map(prompt => (
            <PromptCard
              key={`prompt-${prompt.id}`}
              prompt={prompt}
              onConfigure={() => AppNav.open(navigate, AppRoutes.prompt(prompt.id))}
            />
          ))}
        </Stack>
        <Stack spacing={1}>
          <Typography variant={'h6'} color={'text.primary'}>
            {t('prompts.t_system_title')}
          </Typography>
          <Typography variant={'body2'} color={'text.secondary'}>
            {t('prompts.t_system_description')}
          </Typography>
          {system.map(prompt => (
            <PromptCard
              key={`prompt-${prompt.id}`}
              prompt={prompt}
              onConfigure={() => AppNav.open(navigate, AppRoutes.prompt(prompt.id))}
            />
          ))}
        </Stack>
      </Stack>
    </OutletLayout>
  )
}
