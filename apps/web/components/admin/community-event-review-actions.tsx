'use client'

import { Check, X } from 'lucide-react'
import type { ReactElement } from 'react'
import { toast } from 'sonner'

import { trpc } from '@/lib/trpc'

type CommunityEventReviewActionsProps = {
  readonly event: {
    readonly id: string
    readonly status: 'pending' | 'approved' | 'rejected'
    readonly contactEmail: string | null
    readonly contactPhone: string | null
    readonly createdAt: string
  }
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

/** Who sent a submission and when, with approve / reject. */
export function CommunityEventReviewActions({
  event,
}: CommunityEventReviewActionsProps): ReactElement {
  const utils = trpc.useUtils()
  const setStatus = trpc.communityEvents.setStatus.useMutation({
    onSuccess: () => utils.communityEvents.list.invalidate(),
    onError: (error) => toast.error(error.message),
  })

  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
      <span className="text-xs text-muted-foreground">
        Submitted {dateFormat.format(new Date(event.createdAt))}
        {event.contactEmail ? (
          <>
            {' · '}
            <a href={`mailto:${event.contactEmail}`} className="underline">
              {event.contactEmail}
            </a>
          </>
        ) : null}
        {event.contactPhone ? (
          <>
            {' · '}
            <a href={`tel:${event.contactPhone}`} className="underline">
              {event.contactPhone}
            </a>
          </>
        ) : null}
      </span>
      <div className="flex gap-2">
        {event.status !== 'rejected' ? (
          <button
            type="button"
            disabled={setStatus.isPending}
            onClick={() =>
              setStatus.mutate({ id: event.id, status: 'rejected' })
            }
            className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Reject
          </button>
        ) : null}
        {event.status !== 'approved' ? (
          <button
            type="button"
            disabled={setStatus.isPending}
            onClick={() =>
              setStatus.mutate({ id: event.id, status: 'approved' })
            }
            className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Approve
          </button>
        ) : null}
      </div>
    </footer>
  )
}
