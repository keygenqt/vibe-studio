/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The onboarding card: the top zone, the divider, the copy and the footer.
 */
import { Fragment } from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import { Box, Button, Divider, Stack, Typography } from '@mui/material'

import { AppData } from '../../../constants'

export function OnboardingLayout(props) {
  const { t } = useTranslation()
  const last = props.screen === props.count

  return (
    <Box
      height={1}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        paddingX: 2,
        paddingBottom: 2,
        backgroundColor: 'background.default',
        boxSizing: 'border-box',
      }}
    >
      <Stack
        sx={{
          width: 1,
          maxWidth: 868,
          borderRadius: 2,
          backgroundColor: 'background.paper',
          boxSizing: 'border-box',
        }}
      >
        {/* the top zone: the app mark on the welcome, the step strip after it */}
        <Stack sx={{ minHeight: 288, p: 3, justifyContent: 'center', alignItems: 'center' }}>
          {props.screen === 0 ? (
            <Stack spacing={2} sx={{ alignItems: 'center' }}>
              <Box
                component={'img'}
                src={AppData.images.app_icon}
                alt="Vibe Studio"
                sx={{ width: 96, height: 96 }}
              />
              <Typography variant={'h2'} color={'text.primary'}>
                Vibe Studio
              </Typography>
            </Stack>
          ) : (
            <Stack direction={'row'} sx={{ alignItems: 'flex-start' }}>
              {props.steps.map((item, index) => {
                const Icon = item.icon
                const active = index === props.screen - 1
                return (
                  <Fragment key={item.label}>
                    {index > 0 && (
                      <Box sx={{ height: 78, display: 'flex', alignItems: 'center', px: 1.5 }}>
                        <Box sx={{ width: 32, borderTop: '2px dashed', borderColor: 'divider' }} />
                      </Box>
                    )}
                    <Stack spacing={1} sx={{ alignItems: 'center', width: 96 }}>
                      <Box
                        sx={theme => ({
                          width: 78,
                          height: 78,
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: '1px solid',
                          ...(active
                            ? {
                                borderColor: 'primary.main',
                                bgcolor: theme.alpha(theme.palette.primary.main, 0.08),
                                color: 'primary.main',
                              }
                            : {
                                borderColor: 'divider',
                                bgcolor: 'action.hover',
                                color: 'text.secondary',
                              }),
                          transition: theme.transitions.create(
                            ['border-color', 'background-color', 'color'],
                            {
                              duration: theme.transitions.duration.short,
                            }
                          ),
                        })}
                      >
                        <Icon sx={{ fontSize: 36 }} color={'primary.main'} />
                      </Box>
                      <Typography
                        variant={'body2'}
                        color={active ? 'text.primary' : 'text.secondary'}
                      >
                        {t(item.label)}
                      </Typography>
                    </Stack>
                  </Fragment>
                )
              })}
            </Stack>
          )}
        </Stack>
        <Divider />
        {/* the copy zone: the screen content and the footer */}
        <Stack spacing={2} sx={{ p: 4, alignItems: 'flex-start' }}>
          {props.children}
          <Stack direction={'row'} sx={{ width: 1, alignItems: 'center' }}>
            <Box sx={{ flex: 1 }}>
              {!last && (
                <Button
                  variant={'outlined'}
                  color={'inherit'}
                  sx={{ color: 'text.secondary' }}
                  onClick={props.onSkip}
                >
                  {t('onboarding.t_skip')}
                </Button>
              )}
            </Box>
            <Stack direction={'row'} spacing={1} sx={{ alignItems: 'center' }}>
              {Array.from({ length: props.count + 1 }, (_, i) => (
                <Box
                  key={i}
                  sx={theme => ({
                    height: 8,
                    width: i === props.screen ? 24 : 8,
                    borderRadius: 4,
                    backgroundColor: i === props.screen ? 'primary.main' : theme.palette.divider,
                    transition: theme.transitions.create(['width', 'background-color'], {
                      duration: theme.transitions.duration.short,
                    }),
                  })}
                />
              ))}
            </Stack>
            <Box sx={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
              <Button variant={'contained'} size={'large'} onClick={props.onNext}>
                {props.screen === 0 || last ? t('onboarding.t_start') : t('onboarding.t_next')}
              </Button>
            </Box>
          </Stack>
        </Stack>
      </Stack>
    </Box>
  )
}

OnboardingLayout.propTypes = {
  screen: PropTypes.number.isRequired,
  count: PropTypes.number.isRequired,
  steps: PropTypes.array.isRequired,
  onNext: PropTypes.func.isRequired,
  onSkip: PropTypes.func.isRequired,
  children: PropTypes.node,
}
