/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The attachment chip: the icon by the content kind, the name, the size and the remove action.
 */
import PropTypes from 'prop-types'
import { alpha } from '@mui/material/styles'
import { Chip, Stack, Tooltip, Typography } from '@mui/material'
import ImageIcon from '@mui/icons-material/Image'
import AttachFile from '@mui/icons-material/AttachFile'

import { AppUtils } from '../../../utils'

export function AttachmentChip(props) {
  const { attachment, onDelete, onOpen, limitBytes } = props
  const isImage = attachment.mime?.startsWith('image/')
  // the size share of the limit paints the chip background; the
  // stored message chips render without the limit — default look
  const band =
    limitBytes != null && attachment.size != null
      ? AppUtils.attachmentBand(attachment.size, limitBytes)
      : null
  const chip = (
    <Chip
      size={'small'}
      onClick={onOpen}
      // the history zone selects text everywhere: the chip fights
      // the page rule, so its none also needs !important
      sx={theme => ({
        WebkitUserSelect: 'none !important',
        userSelect: 'none !important',
        // the band color as a light tint; neutral keeps the plain chip
        ...(band &&
          band !== 'neutral' && {
            backgroundColor: alpha(theme.palette[band].main, 0.15),
          }),
        '& *': {
          WebkitUserSelect: 'none !important',
          userSelect: 'none !important',
        },
      })}
      label={
        <Stack direction={'row'} spacing={0.5} alignItems={'center'}>
          {isImage ? <ImageIcon sx={{ fontSize: 14 }} /> : <AttachFile sx={{ fontSize: 14 }} />}
          <Typography variant={'caption'} noWrap color={'text.primary'} sx={{ maxWidth: 180 }}>
            {attachment.name}
          </Typography>
          {attachment.size != null && (
            <Typography variant={'caption'} color={'text.secondary'}>
              {AppUtils.humanBytes(attachment.size)}
            </Typography>
          )}
        </Stack>
      }
      onDelete={onDelete}
    />
  )
  // the full source rides the tooltip: the path or the fetched URL
  return attachment.source != null ? <Tooltip title={attachment.source}>{chip}</Tooltip> : chip
}

AttachmentChip.propTypes = {
  // the attachment metadata: the kind comes from the content sniff
  attachment: PropTypes.shape({
    name: PropTypes.string.isRequired,
    // the file path or the fetched URL; undefined = clipboard image
    source: PropTypes.string,
    mime: PropTypes.string,
    size: PropTypes.number,
  }).isRequired,
  // the remove action of the composer draft; the stored message
  // chips render without it
  onDelete: PropTypes.func,
  // opens the stored file with the OS; the draft chips have no id —
  // undefined keeps the chip inert
  onOpen: PropTypes.func,
  // the per-file limit in bytes; undefined keeps the tint off
  limitBytes: PropTypes.number,
}
