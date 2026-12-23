/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['chat', 'groups_chat', 'settings']
 * INFO: Icon button with a right-placed tooltip.
 */
import PropTypes from 'prop-types'
import { IconButton, Tooltip } from '@mui/material'

export function TooltipIconButton(props) {
  const { size = 'small', disabled = false } = props
  // native sizes pass straight through; 'mini' has no native size — compact square override
  return (
    <Tooltip title={props.title} placement="right">
      <IconButton
        size={size === 'mini' ? 'small' : size}
        disabled={disabled}
        onClick={props.onClick}
        sx={
          size === 'mini'
            ? {
                width: 24,
                height: 24,
                padding: '2px',
                '& .MuiSvgIcon-root': { fontSize: 20 },
                '&.Mui-disabled .MuiSvgIcon-root': { color: 'action.disabled' },
              }
            : undefined
        }
      >
        {props.children}
      </IconButton>
    </Tooltip>
  )
}

TooltipIconButton.propTypes = {
  title: PropTypes.string,
  onClick: PropTypes.func,
  size: PropTypes.oneOf(['small', 'medium', 'large', 'mini']),
  disabled: PropTypes.bool,
  children: PropTypes.element,
}
