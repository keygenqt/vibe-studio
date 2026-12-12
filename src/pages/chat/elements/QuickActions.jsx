/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The quick actions row: attach, the mode toggles and the menu in one group.
 */
import * as React from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Menu,
  MenuItem,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material'
import AttachFile from '@mui/icons-material/AttachFile'
import EditNote from '@mui/icons-material/EditNote'
import Link from '@mui/icons-material/Link'
import Translate from '@mui/icons-material/Translate'

export function QuickActions(props) {
  const { t } = useTranslation()
  // the prompt menu: the paper bubble over the toggle, opened upward
  const [anchorEl, setAnchorEl] = React.useState(null)
  const open = Boolean(anchorEl)

  return (
    <Stack direction={'row'} spacing={1} alignItems={'center'}>
      <ToggleButtonGroup
        size={'small'}
        value={props.quick}
        onChange={(_event, value) =>
          props.onQuick(value.filter(item => item !== 'attach' && item !== 'prompts'))
        }
      >
        <Tooltip title={t('chat.t_attach_file')}>
          <Badge badgeContent={props.attachCount} color={'primary'}>
            <ToggleButton value={'attach'} onClick={props.onAttach} sx={{ px: '8px' }}>
              <AttachFile sx={{ fontSize: 18, color: 'text.primary' }} />
            </ToggleButton>
          </Badge>
        </Tooltip>
        {props.translateEnabled && (
          <Tooltip title={t('chat.t_translate')}>
            <ToggleButton value={'translate'} sx={{ px: '8px' }}>
              <Translate
                sx={{
                  fontSize: 18,
                  color: props.quick.includes('translate') ? 'primary.main' : 'text.primary',
                }}
              />
            </ToggleButton>
          </Tooltip>
        )}
        <Tooltip title={t('chat.t_attach_link')}>
          <ToggleButton value={'links'} sx={{ px: '8px' }}>
            <Link
              sx={{
                fontSize: 18,
                color: props.quick.includes('links') ? 'primary.main' : 'text.primary',
              }}
            />
          </ToggleButton>
        </Tooltip>
        {props.prompts.length > 0 && (
          <Tooltip title={t('chat.t_insert_prompt')}>
            <ToggleButton
              value={'prompts'}
              onClick={event => {
                setAnchorEl(event.currentTarget)
                // the menu close returns focus to the anchor: the
                // toggle must not keep the pressed look
                event.currentTarget.blur()
              }}
              sx={{ px: '8px' }}
            >
              <EditNote sx={{ fontSize: 18, color: 'text.primary' }} />
            </ToggleButton>
          </Tooltip>
        )}
      </ToggleButtonGroup>
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={() => setAnchorEl(null)}
        onClick={() => setAnchorEl(null)}
        slotProps={{
          paper: {
            elevation: 0,
            sx: {
              overflow: 'visible',
              mb: 1.5,
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              bgcolor: 'background.paper',
              filter: 'drop-shadow(0 1px 4px rgba(0, 0, 0, 0.25))',
              // the arrow at the bottom edge: the menu opens upward
              '&::before': {
                content: '""',
                display: 'block',
                position: 'absolute',
                bottom: 0,
                left: 14,
                width: 10,
                height: 10,
                bgcolor: 'background.paper',
                borderBottom: '1px solid',
                borderRight: '1px solid',
                borderColor: 'divider',
                transform: 'translateY(50%) rotate(45deg)',
                zIndex: 0,
              },
              // the long lists scroll inside: the paper keeps the arrow
              '& .MuiMenu-list': {
                maxHeight: '200px',
                overflowY: 'auto',
              },
            },
          },
        }}
        transformOrigin={{ horizontal: 'left', vertical: 'bottom' }}
        anchorOrigin={{ horizontal: 'left', vertical: 'top' }}
      >
        {props.prompts.map(prompt => (
          <MenuItem
            key={prompt.id}
            onClick={() => props.onInsertPrompt(prompt.text)}
            sx={{ maxWidth: 320 }}
          >
            <Stack spacing={0.25} sx={{ minWidth: 0 }}>
              <Typography variant={'body2'} noWrap>
                {prompt.key}
              </Typography>
              <Typography variant={'caption'} color={'text.secondary'} noWrap>
                {prompt.text}
              </Typography>
            </Stack>
          </MenuItem>
        ))}
      </Menu>
    </Stack>
  )
}

QuickActions.propTypes = {
  quick: PropTypes.array.isRequired,
  onQuick: PropTypes.func.isRequired,
  // opens the file picker; the selected paths land in the draft
  onAttach: PropTypes.func.isRequired,
  translateEnabled: PropTypes.bool.isRequired,
  // the custom prompts of the menu: key as the title, text as the preview
  prompts: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number.isRequired,
      key: PropTypes.string.isRequired,
      text: PropTypes.string.isRequired,
    })
  ).isRequired,
  // inserts the prompt text into the draft at the cursor
  onInsertPrompt: PropTypes.func.isRequired,
  attachCount: PropTypes.number,
}
