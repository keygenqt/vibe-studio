/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['chat']
 * INFO: The composer quick toggles read.
 */
import { useSelector } from 'react-redux'

export function useQuick() {
  const quick = useSelector(s => s.ui.quick)

  return {
    quick,
  }
}
