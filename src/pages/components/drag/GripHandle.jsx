/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components', 'hooks']
 * INFO: The reorder grip: the drag strip of a row, wired to useDragReorder.
 */
import PropTypes from 'prop-types'
import { Box } from '@mui/material'
import DragIndicator from '@mui/icons-material/DragIndicator'

export function GripHandle(props) {
  return (
    <Box
      {...props.handleProps}
      sx={{
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        // the pointer events stay with the grip during the drag
        touchAction: 'none',
        cursor: props.dragging ? 'grabbing' : 'grab',
        color: 'text.disabled',
        '&:hover': { color: 'text.secondary' },
      }}
    >
      <DragIndicator fontSize={'small'} />
    </Box>
  )
}

GripHandle.propTypes = {
  handleProps: PropTypes.object,
  dragging: PropTypes.bool,
}
