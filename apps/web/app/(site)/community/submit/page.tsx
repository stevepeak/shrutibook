import type { Metadata } from 'next'
import Link from 'next/link'

import { SubmitEventForm } from '@/components/community/submit-event-form'
import { turnstileSiteKey } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Submit an event · Mancos & Dolores',
  description: 'Add your event to the Mancos & Dolores community calendar.',
}

// Reads bindings (Turnstile config) per request.
export const dynamic = 'force-dynamic'

/** The public form anyone can use to add an event to the calendar. */
export default function SubmitCommunityEventPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-10 md:py-16">
      <header className="flex flex-col gap-2">
        <Link
          href="/community"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Community calendar
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Submit an event</h1>
        <p className="text-muted-foreground">
          Share what&apos;s happening in Mancos or Dolores. Events show on the
          calendar once they&apos;ve been reviewed.
        </p>
      </header>
      <SubmitEventForm turnstileSiteKey={turnstileSiteKey()} />
    </main>
  )
}
