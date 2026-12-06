/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The macOS title bar: the theme and language actions.
 */
import { useTranslation } from 'react-i18next'
import { AppBar, Box, IconButton, Stack, Toolbar, Tooltip } from '@mui/material'
import DarkMode from '@mui/icons-material/DarkMode'
import DesktopWindows from '@mui/icons-material/DesktopWindows'
import LightMode from '@mui/icons-material/LightMode'
import Translate from '@mui/icons-material/Translate'

import { LOCALES } from '../../../constants'
import { SettingsMethod, useSettings } from '../../../core/settings'
import { useWorkspace } from '../../../core/workspace'

export function MacosBar() {
  const { t } = useTranslation()
  const { settings } = useSettings()
  const { onboarded } = useWorkspace()
  const theme = settings.appearanceTheme
  // the cycle persists the choice; the resolved mode re-derives on the event
  const onCycle = () => {
    const next = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light'
    SettingsMethod.save({ appearanceTheme: next }).catch(console.error)
  }
  // the language cycle persists the choice; i18n follows the settings copy
  const onCycleLocale = () => {
    const next = LOCALES[(LOCALES.indexOf(settings.appearanceLocale) + 1) % LOCALES.length]
    SettingsMethod.save({ appearanceLocale: next }).catch(console.error)
  }
  return (
    <AppBar
      position="static"
      variant="dense"
      sx={{
        zIndex: 99,
        position: 'relative',
        backgroundColor: 'transparent',
        // the base layout's 10px inset moved here with the bar
        px: '10px',
        transition: 'none !important',
      }}
    >
      <Toolbar data-tauri-drag-region>
        <Box sx={{ flexGrow: 1 }} data-tauri-drag-region />
        <Stack direction={'row'} spacing={1} sx={{ marginRight: '-6px' }}>
          {/* the onboarding-only switch: the language is picked before the settings exist */}
          {onboarded === false && (
            <Tooltip title={t('main.t_language')}>
              <IconButton size="small" sx={{ p: '2px' }} onClick={onCycleLocale}>
                <Translate sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          )}
          <Tooltip title={t('main.t_theme')}>
            <IconButton size="small" sx={{ p: '2px' }} onClick={onCycle}>
              {theme === 'light' ? (
                <LightMode sx={{ fontSize: 16 }} />
              ) : theme === 'dark' ? (
                <DarkMode sx={{ fontSize: 16 }} />
              ) : (
                <DesktopWindows sx={{ fontSize: 16 }} />
              )}
            </IconButton>
          </Tooltip>
        </Stack>
      </Toolbar>
    </AppBar>
  )
}
