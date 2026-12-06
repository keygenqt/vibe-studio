/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The groups step copy: overline, title and text.
 */
import { useTranslation } from 'react-i18next'
import { Typography } from '@mui/material'

export function OnboardingGroups() {
  const { t } = useTranslation()
  return (
    <>
      <Typography variant={'h5'} color={'text.primary'}>
        {t('onboarding.t_groups_title')}
      </Typography>
      <Typography variant={'body1'} color={'text.secondary'}>
        {t('onboarding.t_groups_text')}
      </Typography>
    </>
  )
}
