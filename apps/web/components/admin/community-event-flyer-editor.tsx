'use client'

import { Trash2 } from 'lucide-react'
import type { ReactElement } from 'react'
import { toast } from 'sonner'

import { trpc } from '@/lib/trpc'

type CommunityEventFlyerEditorProps = {
  readonly eventId: string
  readonly url: string
}

/** A submission's flyer, which the admin can take off. Saves at once. */
export function CommunityEventFlyerEditor({
  eventId,
  url,
}: CommunityEventFlyerEditorProps): ReactElement {
  const utils = trpc.useUtils()
  const remove = trpc.communityEvents.removeFlyer.useMutation({
    onSuccess: () => utils.communityEvents.list.invalidate(),
    onError: (error) => toast.error(error.message),
  })

  return (
    <section className="flex flex-col gap-2">
      <span className="text-sm font-medium">Flyer</span>
      <div className="flex items-center gap-3 rounded-lg border border-border p-3">
        <img src={url} alt="" className="h-16 w-16 rounded object-cover" />
        <button
          type="button"
          disabled={remove.isPending}
          onClick={() => remove.mutate({ id: eventId })}
          className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Remove flyer
        </button>
      </div>
    </section>
  )
}
