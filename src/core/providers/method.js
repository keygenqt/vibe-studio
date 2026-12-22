/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['providers']
 * INFO: The providers block writes.
 */
import { ProvidersTauri } from './tauri'

export const ProvidersMethod = {
  saveProvider: function (provider) {
    return ProvidersTauri.saveProvider(provider)
  },
  deleteProvider: function (id) {
    return ProvidersTauri.deleteProvider(id)
  },
  saveProviderModel: function (model, config) {
    return ProvidersTauri.saveProviderModel(model, config)
  },
  saveProviderModels: function (providerId, checked) {
    return ProvidersTauri.saveProviderModels(providerId, checked)
  },
  setProviderPositions: function (ids) {
    return ProvidersTauri.setProviderPositions(ids)
  },
}
