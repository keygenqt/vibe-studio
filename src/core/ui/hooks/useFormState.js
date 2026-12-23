/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['groups_chat', 'prompts', 'providers']
 * INFO: The form state flags read.
 */
import { useSelector } from 'react-redux'

export function useFormState() {
  const formState = useSelector(s => s.ui.formState)

  return {
    formState,
  }
}
