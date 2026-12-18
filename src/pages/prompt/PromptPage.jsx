/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components', 'hooks']
 * INFO: Prompt add/edit page over the prompts block.
 */
import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Stack } from '@mui/material'

import { PromptForm } from './elements/PromptForm'
import { PageHeader } from '../components/views'
import { OutletLayout } from '../../layouts'
import { usePrompt } from '../../core'

export function PromptPage() {
  const { promptId } = useParams()
  const { t } = useTranslation()
  const isEdit = Boolean(promptId)
  const pid = Number(promptId)
  const { prompt, ready: rowReady, error: rowError } = usePrompt(isEdit ? pid : undefined)

  return (
    <OutletLayout ready={rowReady} error={rowError}>
      <Stack spacing={2}>
        <PageHeader
          title={isEdit ? (prompt?.key ?? t('prompt.t_title')) : t('prompts.t_add')}
          subtitle={
            isEdit && prompt?.kind === 'global'
              ? t('prompt.t_subtitle_global')
              : isEdit && prompt?.kind === 'system'
                ? t('prompt.t_subtitle_system')
                : t('prompt.t_subtitle_custom')
          }
        />
        {!isEdit || prompt ? (
          <PromptForm
            isEdit={isEdit}
            id={isEdit ? prompt.id : 0}
            keyName={prompt?.key}
            text={prompt?.text}
            kind={prompt?.kind}
            variables={prompt?.variables ?? []}
            defaultText={prompt?.defaultText ?? null}
          />
        ) : null}
      </Stack>
    </OutletLayout>
  )
}
