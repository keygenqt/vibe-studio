/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The first-run walkthrough: the welcome and the provider → settings → groups → chat steps.
 */
import { useState } from 'react'
import ChatBubbleOutline from '@mui/icons-material/ChatBubbleOutline'
import Forum from '@mui/icons-material/Forum'
import Settings from '@mui/icons-material/Settings'
import VpnKey from '@mui/icons-material/VpnKey'

import { UiMethod, WorkspaceMethod } from '../../core'
import { OnboardingLayout } from './elements/OnboardingLayout'
import { OnboardingChat } from './elements/OnboardingChat'
import { OnboardingGroups } from './elements/OnboardingGroups'
import { OnboardingProvider } from './elements/OnboardingProvider'
import { OnboardingSettings } from './elements/OnboardingSettings'
import { OnboardingWelcome } from './elements/OnboardingWelcome'

// the walkthrough steps after the welcome: the strip icons and captions
const ONBOARDING_STEPS = [
  { icon: VpnKey, label: 'onboarding.t_step_provider' },
  { icon: Settings, label: 'onboarding.t_step_settings' },
  { icon: Forum, label: 'onboarding.t_step_groups' },
  { icon: ChatBubbleOutline, label: 'onboarding.t_step_chat' },
]

export function OnboardingPage() {
  // 0 — the welcome, 1..4 — the walkthrough steps
  const [screen, setScreen] = useState(0)

  // skip and the last step write the same flag: the walkthrough is over
  const finish = () => {
    WorkspaceMethod.save({ onboarded: true }).catch(err => UiMethod.showErrorMessage(String(err)))
  }

  const onNext = () => (screen === ONBOARDING_STEPS.length ? finish() : setScreen(screen + 1))

  return (
    <OnboardingLayout
      screen={screen}
      count={ONBOARDING_STEPS.length}
      steps={ONBOARDING_STEPS}
      onNext={onNext}
      onSkip={finish}
    >
      {screen === 0 && <OnboardingWelcome />}
      {screen === 1 && <OnboardingProvider />}
      {screen === 2 && <OnboardingSettings />}
      {screen === 3 && <OnboardingGroups />}
      {screen === 4 && <OnboardingChat />}
    </OnboardingLayout>
  )
}
