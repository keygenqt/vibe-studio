/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['app', 'chat']
 * INFO: The static app asset paths.
 */
import app_icon from '../assets/images/app_icon.svg'
import bash from '../assets/images/languages/bash.svg'
import c from '../assets/images/languages/c.svg'
import cpp from '../assets/images/languages/cpp.svg'
import csharp from '../assets/images/languages/csharp.svg'
import css from '../assets/images/languages/css.svg'
import dart from '../assets/images/languages/dart.svg'
import docker from '../assets/images/languages/docker.svg'
import elixir from '../assets/images/languages/elixir.svg'
import erlang from '../assets/images/languages/erlang.svg'
import go from '../assets/images/languages/go.svg'
import haskell from '../assets/images/languages/haskell.svg'
import html from '../assets/images/languages/html.svg'
import java from '../assets/images/languages/java.svg'
import javascript from '../assets/images/languages/javascript.svg'
import json from '../assets/images/languages/json.svg'
import kotlin from '../assets/images/languages/kotlin.svg'
import markdown from '../assets/images/languages/markdown.svg'
import php from '../assets/images/languages/php.svg'
import python from '../assets/images/languages/python.svg'
import ruby from '../assets/images/languages/ruby.svg'
import rust from '../assets/images/languages/rust.svg'
import swift from '../assets/images/languages/swift.svg'
import toml from '../assets/images/languages/toml.svg'
import typescript from '../assets/images/languages/typescript.svg'
import xml from '../assets/images/languages/xml.svg'
import yaml from '../assets/images/languages/yaml.svg'
import zig from '../assets/images/languages/zig.svg'

export const AppData = {
  images: {
    app_icon: app_icon,
    // the language icons of the code block captions: the width is
    // per icon — wide logos get their own slot, edit in place
    languages: {
      bash: { icon: bash, width: 14 },
      c: { icon: c, width: 12 },
      cpp: { icon: cpp, width: 16 },
      csharp: { icon: csharp, width: 16 },
      css: { icon: css, width: 14 },
      dart: { icon: dart, width: 12 },
      docker: { icon: docker, width: 16 },
      elixir: { icon: elixir, width: 12 },
      erlang: { icon: erlang, width: 14 },
      go: { icon: go, width: 14 },
      haskell: { icon: haskell, width: 14 },
      html: { icon: html, width: 15 },
      java: { icon: java, width: 16 },
      javascript: { icon: javascript, width: 12 },
      json: { icon: json, width: 14 },
      kotlin: { icon: kotlin, width: 14 },
      markdown: { icon: markdown, width: 14 },
      php: { icon: php, width: 14 },
      python: { icon: python, width: 16 },
      ruby: { icon: ruby, width: 14 },
      rust: { icon: rust, width: 16 },
      swift: { icon: swift, width: 14 },
      toml: { icon: toml, width: 14 },
      typescript: { icon: typescript, width: 12 },
      xml: { icon: xml, width: 16 },
      yaml: { icon: yaml, width: 14 },
      zig: { icon: zig, width: 12 },
    },
  },
}
