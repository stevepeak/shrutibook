'use client'

import type { Recurrence } from '@app/utils'
import { Loader2 } from 'lucide-react'
import { type FormEvent, type ReactElement, useState } from 'react'

import { EventFields } from '@/components/community/event-fields'
import { readEventFields } from '@/components/community/read-event-fields'
import { trpc } from '@/lib/trpc'

import { CommunityEventFlyerEditor } from './community-event-flyer-editor'
import { CommunityEventImageEditor } from './community-event-image-editor'

type CommunityEventEditFormProps = {
  readonly event: {
    readonly id: string
    readonly town: 'mancos' | 'dolores'
    readonly name: string
    readonly host: string
    readonly date: string
    readonly recurrence: Recurrence | null
    readonly recurrenceUntil: string | null
    readonly startTime: string
    readonly endTime: string | null
    readonly venue: string | null
    readonly description: string
    readonly cost: 'free' | 'donation' | 'paid'
    readonly costDetails: string | null
    readonly registrationUrl: string | null
    readonly contactEmail: string | null
    readonly contactPhone: string | null
    readonly flyerUrl: string | null
    readonly images: readonly { url: string; isAiGenerated: boolean }[]
  }
  /** Back to the card, saved or not. */
  readonly onDone: () => void
}

/** An admin's edit of a submission: its details, flyer and images. */
export function CommunityEventEditForm({
  event,
  onDone,
}: CommunityEventEditFormProps): ReactElement {
  const [error, setError] = useState<string | null>(null)
  const utils = trpc.useUtils()
  const update = trpc.communityEvents.update.useMutation({
    onSuccess: async () => {
      await utils.communityEvents.list.invalidate()
      onDone()
    },
    onError: (e) => setError(e.message),
  })

  function handleSubmit(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault()
    const fields = readEventFields(new FormData(e.currentTarget))
    if (!fields) return
    setError(null)
    update.mutate({ id: event.id, event: fields })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-6 rounded-lg border border-primary bg-card p-4 sm:p-5"
    >
      <EventFields
        isAdmin
        initial={{
          ...event,
          contactEmail: event.contactEmail ?? '',
          contactPhone: event.contactPhone ?? '',
        }}
      />

      {event.flyerUrl ? (
        <CommunityEventFlyerEditor eventId={event.id} url={event.flyerUrl} />
      ) : null}
      {event.images.length > 0 ? (
        <section className="flex flex-col gap-2">
          <span className="text-sm font-medium">Images for social media</span>
          <ul className="flex flex-col gap-3">
            {event.images.map((image) => (
              <li key={image.url}>
                <CommunityEventImageEditor image={image} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={update.isPending}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
        >
          {update.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          Save
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-md border border-border px-4 py-2 text-sm hover:bg-muted"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
