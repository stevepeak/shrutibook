'use client'

import { Pencil } from 'lucide-react'
import { type ComponentProps, type ReactElement, useState } from 'react'

import { CommunityEventCard } from '@/components/community/community-event-card'

import { CommunityEventEditForm } from './community-event-edit-form'
import { CommunityEventReviewActions } from './community-event-review-actions'

type CommunityEventReviewItemProps = {
  readonly event: ComponentProps<typeof CommunityEventCard>['event'] &
    ComponentProps<typeof CommunityEventEditForm>['event'] &
    ComponentProps<typeof CommunityEventReviewActions>['event']
}

/** One submission in the review queue: its card, or the form to edit it. */
export function CommunityEventReviewItem({
  event,
}: CommunityEventReviewItemProps): ReactElement {
  const [isEditing, setIsEditing] = useState(false)

  if (isEditing) {
    return (
      <CommunityEventEditForm
        event={event}
        onDone={() => setIsEditing(false)}
      />
    )
  }
  return (
    <CommunityEventCard event={event}>
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        className="inline-flex w-fit items-center gap-1 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted"
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
        Edit
      </button>
      <CommunityEventReviewActions event={event} />
    </CommunityEventCard>
  )
}
