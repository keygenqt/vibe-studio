/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['app']
 * INFO: The welcome screen copy.
 */
import { useTranslation } from 'react-i18next'
import { Typography } from '@mui/material'

export function OnboardingWelcome() {
  const { t } = useTranslation()
  return (
    <>
      <Typography variant={'h5'} color={'text.primary'}>
        {t('onboarding.t_hello_title')}
      </Typography>
      <Typography variant={'body1'} color={'text.secondary'}>
        {t('onboarding.t_hello_text')}
      </Typography>
    </>
  )
}
