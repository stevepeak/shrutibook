import type { Metadata } from 'next'

import { PasskeysSection } from '@/components/settings/passkeys-section'
import { PasswordSection } from '@/components/settings/password-section'
import { SecurityLogSection } from '@/components/settings/security-log-section'
import { SessionsSection } from '@/components/settings/sessions-section'
import { listSecurityEvents } from '@/lib/audit'
import { getRequestSession } from '@/lib/request-session'

export const metadata: Metadata = { title: 'Security' }

export default async function SecuritySettingsPage() {
  const session = await getRequestSession()
  const events = session ? await listSecurityEvents(session.user.id) : []

  return (
    <>
      <PasswordSection />
      <PasskeysSection />
      <SessionsSection />
      <SecurityLogSection entries={events} />
    </>
  )
}
