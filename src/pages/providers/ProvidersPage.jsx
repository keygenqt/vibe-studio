/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components', 'hooks']
 * INFO: Providers settings section: the provider list with drag reorder.
 */
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Stack } from '@mui/material'

import { ProviderCard } from './elements/ProviderCard'
import { DashedButton } from '../components/buttons'
import { PageHeader } from '../components/views'
import { OutletLayout } from '../../layouts'
import { AppRoutes } from '../../constants'
import { AppNav } from '../../utils'
import { useDragReorder } from '../../hooks'
import { ProvidersMethod, UiMethod, useCatalog, useProviders } from '../../core'

export function ProvidersPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { providers, ready: providersReady, error: providersError } = useProviders()
  const { catalog, ready: catalogReady, error: catalogError } = useCatalog()
  // the drag holds a local order, the drop commits it in one command
  const reorder = useDragReorder({
    items: providers,
    onCommit: ids =>
      ProvidersMethod.setProviderPositions(ids).catch(err => {
        UiMethod.showErrorMessage(String(err))
        throw err
      }),
  })

  // any resource failed: the error paints over the loader
  const failure = providersError ?? catalogError
  const ready = providersReady && catalogReady

  return (
    <OutletLayout ready={ready} error={failure}>
      <Stack spacing={2}>
        <PageHeader title={t('settings.t_providers')} subtitle={t('providers.t_subtitle')} />
        <DashedButton onClick={() => AppNav.open(navigate, AppRoutes.providerAdd())}>
          {t('providers.t_add')}
        </DashedButton>
        <Stack spacing={2} ref={reorder.containerRef}>
          {(reorder.ordered ?? []).map((provider, index) => (
            <ProviderCard
              key={`provider-${provider.id}`}
              provider={provider}
              color={(catalog ?? []).find(info => info.provider === provider.provider)?.color}
              handleProps={reorder.handleProps(index)}
              dragging={reorder.dragging}
              itemStyle={reorder.itemStyle(index)}
              onConfigure={() => AppNav.open(navigate, AppRoutes.provider(provider.id))}
            />
          ))}
        </Stack>
      </Stack>
    </OutletLayout>
  )
}
