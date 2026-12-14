import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'

import { CommunityEventReview } from '@/components/admin/community-event-review'
import { getAuth } from '@/lib/auth'
import { canUseWorkflows } from '@/lib/wf-access'

export const metadata: Metadata = { title: 'Community events' }

/** Review public submissions to the Mancos & Dolores calendar. */
export default async function CommunityEventsAdminPage() {
  // The proxy only checks for a cookie; the tRPC procedures check again.
  const session = await getAuth().api.getSession({ headers: await headers() })
  if (!session) redirect('/login?redirectTo=/admin/community-events')
  if (!canUseWorkflows(session.user.email)) notFound()

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 md:px-8 md:py-10">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Community events
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Submitted from{' '}
          <a href="/community/submit" className="underline">
            /community/submit
          </a>
          . Approved events show on{' '}
          <a href="/community" className="underline">
            /community
          </a>
          .
        </p>
      </header>
      <CommunityEventReview />
    </main>
  )
}
