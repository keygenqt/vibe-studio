/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['app', 'settings']
 * INFO: The localStorage background cache.
 */
export const AppStorage = {
  // the background painted by index.html before the app loads
  readWindowBackground: function () {
    return localStorage.getItem('window.background')
  },

  writeWindowBackground: function (color) {
    localStorage.setItem('window.background', color)
  },
}
