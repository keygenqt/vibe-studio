/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The provider step copy: overline, title and text.
 */
import { useTranslation } from 'react-i18next'
import { Typography } from '@mui/material'

export function OnboardingProvider() {
  const { t } = useTranslation()
  return (
    <>
      <Typography variant={'h5'} color={'text.primary'}>
        {t('onboarding.t_provider_title')}
      </Typography>
      <Typography variant={'body1'} color={'text.secondary'}>
        {t('onboarding.t_provider_text')}
      </Typography>
    </>
  )
}
