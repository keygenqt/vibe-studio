/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The chat usage stats: token breakdown by artifact and the speed.
 */
import PropTypes from 'prop-types'
import { Box, LinearProgress, Stack, Typography } from '@mui/material'
import ArrowDownward from '@mui/icons-material/ArrowDownward'
import ArrowUpward from '@mui/icons-material/ArrowUpward'
import AttachFile from '@mui/icons-material/AttachFile'
import ChatBubbleOutline from '@mui/icons-material/ChatBubbleOutline'
import Forum from '@mui/icons-material/Forum'
import Speed from '@mui/icons-material/Speed'
import { useTranslation } from 'react-i18next'

import { AppUtils } from '../../../utils'
import { TooltipView } from './TooltipView'

// the stats icons sit on the themed tooltip bubble
const ICON_SX = { fontSize: 14, color: 'text.secondary' }
// the compact line icons replace the arrow characters
const COMPACT_ICON_SX = { fontSize: 13 }

export function StatsView(props) {
  const { t } = useTranslation()
  const stats = props.stats
  const cacheReset = props.cacheReset ?? false
  if (!stats) return null
  // the full sums from the hook: the context is the measured input
  // plus the cache hits, the output adds the generated artifacts
  const context = stats.tokensFullInput ?? 0
  const output = stats.tokensFullOutput ?? 0
  // only the measured facts paint: what the provider did not report
  // stays out of the view
  const hasContext = context > 0
  const hasCached = stats.tokensCached > 0
  const hasInput = stats.tokensInput > 0
  const hasAnswer = stats.tokensOutput > 0
  const hasThinking = stats.tokensThinking > 0
  const hasSpeed = stats.tokensPerSecond != null
  if (!hasContext && output === 0) return null

  const limit = props.contextLimit != null ? props.contextLimit * 1000 : null
  // the footer sums the artifacts: summary, compress and translate
  const artifacts =
    (stats.tokensSummary ?? 0) + (stats.tokensCompress ?? 0) + (stats.tokensTranslate ?? 0)

  // the indented sub-row of a section
  const subRow = (key, label, value) => (
    <Stack key={key} direction={'row'} spacing={1} alignItems={'center'}>
      <Typography variant={'caption'} color={'text.secondary'} noWrap>
        {label}
      </Typography>
      <Typography variant={'caption'} sx={{ ml: 'auto' }}>
        {value}
      </Typography>
    </Stack>
  )

  // the section header with the icon and the indented sub-rows
  const section = (icon, label, value, subs) => (
    <Box>
      <Stack direction={'row'} spacing={1} alignItems={'center'}>
        {icon}
        <Typography variant={'caption'}>{label}</Typography>
        <Typography variant={'caption'} sx={{ ml: 'auto' }}>
          {value}
        </Typography>
      </Stack>
      {subs.length > 0 && (
        <Stack spacing={0.25} sx={{ pl: '22px', pt: 0.25 }}>
          {subs}
        </Stack>
      )}
    </Box>
  )

  return (
    <TooltipView
      title={
        <Stack spacing={1} sx={{ minWidth: 220, py: 0.5 }}>
          {hasContext && (
            <Box>
              <Stack direction={'row'} spacing={1} alignItems={'center'}>
                <ArrowUpward sx={ICON_SX} />
                <Typography variant={'caption'}>{t('chat.t_stats_context')}</Typography>
                <Typography variant={'caption'} sx={{ ml: 'auto' }}>
                  {limit != null
                    ? `${AppUtils.human(context)} / ${AppUtils.human(limit)}`
                    : AppUtils.human(context)}
                </Typography>
              </Stack>
              {limit != null && (
                <LinearProgress
                  variant={'determinate'}
                  color={context > limit ? 'error' : 'primary'}
                  value={Math.min(100, (context / limit) * 100)}
                  sx={{ mt: 0.5, height: 4, borderRadius: 1 }}
                />
              )}
              {(hasCached || hasInput) && (
                <Stack spacing={0.25} sx={{ pl: '22px', pt: 0.25 }}>
                  {hasCached &&
                    subRow('cached', t('chat.t_stats_cached'), AppUtils.human(stats.tokensCached))}
                  {hasInput &&
                    subRow('input', t('chat.t_stats_input'), AppUtils.human(stats.tokensInput))}
                </Stack>
              )}
            </Box>
          )}
          {hasAnswer &&
            section(
              <ChatBubbleOutline sx={ICON_SX} />,
              t('chat.t_stats_answer'),
              AppUtils.human(stats.tokensOutput),
              hasThinking
                ? [
                    subRow(
                      'thinking',
                      t('chat.t_stats_thinking'),
                      AppUtils.human(stats.tokensThinking)
                    ),
                  ]
                : []
            )}
          {hasSpeed && (
            <Stack direction={'row'} spacing={1} alignItems={'center'}>
              <Speed sx={ICON_SX} />
              <Typography variant={'caption'} color={'text.secondary'}>
                {t('chat.t_stats_speed')}
              </Typography>
              <Typography variant={'caption'} sx={{ ml: 'auto' }}>
                {AppUtils.human(stats.tokensPerSecond)} t/s
              </Typography>
            </Stack>
          )}
          <Stack direction={'row'} spacing={1} alignItems={'center'}>
            <Forum sx={ICON_SX} />
            <Typography variant={'caption'} color={'text.secondary'}>
              {t('chat.t_stats_messages')}
            </Typography>
            <Typography variant={'caption'} sx={{ ml: 'auto' }}>
              {AppUtils.human(stats.messages)}
            </Typography>
          </Stack>
          <Stack direction={'row'} spacing={1} alignItems={'center'}>
            <AttachFile sx={ICON_SX} />
            <Typography variant={'caption'} color={'text.secondary'}>
              {t('chat.t_stats_attachments')}
            </Typography>
            <Typography variant={'caption'} sx={{ ml: 'auto' }}>
              {AppUtils.humanBytes(stats.attachmentsBytes)}
            </Typography>
          </Stack>
          {artifacts > 0 && (
            <Stack
              direction={'row'}
              spacing={1}
              alignItems={'center'}
              sx={{ pt: 1, borderTop: '1px solid', borderColor: 'divider' }}
            >
              <Typography variant={'caption'} color={'text.secondary'} noWrap>
                {[
                  t('chat.t_stats_summary'),
                  t('chat.t_stats_compress'),
                  t('chat.t_stats_translate'),
                ].join(', ')}
              </Typography>
              <Typography variant={'caption'} sx={{ ml: 'auto' }}>
                {AppUtils.human(artifacts)}
              </Typography>
            </Stack>
          )}
        </Stack>
      }
    >
      <Typography
        variant={'caption'}
        noWrap
        color={cacheReset ? 'error.main' : 'text.secondary'}
        sx={{
          minWidth: 0,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.5,
        }}
      >
        {hasContext && (
          <Box component={'span'} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
            <ArrowUpward
              sx={{ ...COMPACT_ICON_SX, color: cacheReset ? 'error.main' : undefined }}
            />
            {AppUtils.human(context)}
          </Box>
        )}
        {output > 0 && (
          <Box component={'span'} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
            <ArrowDownward
              sx={{ ...COMPACT_ICON_SX, color: cacheReset ? 'error.main' : undefined }}
            />
            {AppUtils.human(output)}
          </Box>
        )}
      </Typography>
    </TooltipView>
  )
}

StatsView.propTypes = {
  // the chat usage stats from Rust, the full sums added in useChat
  stats: PropTypes.shape({
    tokensFullInput: PropTypes.number,
    tokensFullOutput: PropTypes.number,
    tokensOutput: PropTypes.number,
    tokensThinking: PropTypes.number,
    tokensTranslate: PropTypes.number,
    tokensSummary: PropTypes.number,
    tokensCompress: PropTypes.number,
    tokensInput: PropTypes.number,
    tokensCached: PropTypes.number,
    tokensPerSecond: PropTypes.number,
    messages: PropTypes.number,
    attachmentsBytes: PropTypes.number,
  }),
  // the context limit in thousands of tokens, from the settings
  contextLimit: PropTypes.number,
  // the cache reset flag: the line paints red while the collapse stands
  cacheReset: PropTypes.bool,
}
