import type { Viewport } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { AppShell } from '@/components/app-shell/app-shell'
import { SIDEBAR_COLLAPSED_COOKIE } from '@/components/app-shell/nav'
import { userHasBand } from '@/lib/band-access'
import { getDb } from '@/lib/db'
import { getRequestSession } from '@/lib/request-session'
import { canUseWorkflows } from '@/lib/wf-access'

// The app is laid out to fit a phone's width, so pinching and the zoom-in on
// focusing a field only knock it out of place. (iOS ignores `userScalable`;
// the shell's `touch-action` stops pinching there.)
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

// Reads the session (and the 007 allowlist binding) per request.
export const dynamic = 'force-dynamic'

/**
 * The signed-in app: sidebar + main pane. The server read seeds the sidebar
 * so it doesn't flash in; the client session takes over after hydration.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const db = getDb()
  const session = await getRequestSession()
  // Everything in the app belongs to a band: make or join one first.
  if (session && !(await userHasBand({ db, userId: session.user.id }))) {
    redirect('/onboarding')
  }
  const user = session?.user
    ? {
        name: session.user.name ?? null,
        email: session.user.email,
        image: session.user.image ?? null,
      }
    : null
  const isAdmin = canUseWorkflows(user?.email)
  const cookieStore = await cookies()
  const initialCollapsed =
    cookieStore.get(SIDEBAR_COLLAPSED_COOKIE)?.value === 'true'

  return (
    <AppShell
      user={user}
      userId={session?.user.id ?? null}
      isAdmin={isAdmin}
      isImpersonating={Boolean(session?.session.impersonatedBy)}
      initialCollapsed={initialCollapsed}
    >
      {children}
    </AppShell>
  )
}
