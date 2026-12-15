import type { Metadata } from 'next'

import { ProfileSection } from '@/components/settings/profile-section'
import { getRequestSession } from '@/lib/request-session'

export const metadata: Metadata = { title: 'Profile' }

export default async function ProfileSettingsPage() {
  const session = await getRequestSession()
  if (!session) return null

  return (
    <ProfileSection
      initialName={session.user.name ?? ''}
      initialImage={session.user.image ?? null}
      email={session.user.email}
    />
  )
}
