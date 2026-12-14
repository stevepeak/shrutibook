'use client'

import { type ReactElement, useState } from 'react'

import { CommunityEventCard } from '@/components/community/community-event-card'
import { EmptyState, LoadingState } from '@/components/states'
import { trpc } from '@/lib/trpc'

import { CommunityEventReviewActions } from './community-event-review-actions'

type Status = 'pending' | 'approved' | 'rejected'

const TABS: { status: Status; label: string }[] = [
  { status: 'pending', label: 'To review' },
  { status: 'approved', label: 'Approved' },
  { status: 'rejected', label: 'Rejected' },
]

/** Community event submissions by status, with approve / reject. */
export function CommunityEventReview(): ReactElement {
  const [status, setStatus] = useState<Status>('pending')
  const events = trpc.communityEvents.list.useQuery({ status })

  return (
    <div className="flex flex-col gap-4">
      <nav className="flex gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.status}
            type="button"
            onClick={() => setStatus(tab.status)}
            aria-pressed={tab.status === status}
            className="rounded-full border border-border px-3 py-1 text-sm hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {tab.label}
          </button>
        ))}
      </nav>
      {events.isPending ? (
        <LoadingState />
      ) : events.data?.length ? (
        <ul className="flex flex-col gap-4">
          {events.data.map((event) => (
            <li key={event.id}>
              <CommunityEventCard event={event}>
                <CommunityEventReviewActions event={event} />
              </CommunityEventCard>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Nothing here" />
      )}
    </div>
  )
}
