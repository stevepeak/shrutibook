'use client'

import { Trash2 } from 'lucide-react'
import type { ReactElement } from 'react'
import { toast } from 'sonner'

import { trpc } from '@/lib/trpc'

type CommunityEventImageEditorProps = {
  readonly image: { readonly url: string; readonly isAiGenerated: boolean }
}

const toggleClass =
  'rounded-md border border-input px-3 py-1.5 text-sm aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:opacity-50'

/** One social image: fix its AI label or remove it. Saves at once. */
export function CommunityEventImageEditor({
  image,
}: CommunityEventImageEditorProps): ReactElement {
  const utils = trpc.useUtils()
  const options = {
    onSuccess: () => utils.communityEvents.list.invalidate(),
    onError: (error: { message: string }) => toast.error(error.message),
  }
  const setAi = trpc.communityEvents.setImageAi.useMutation(options)
  const remove = trpc.communityEvents.removeImage.useMutation(options)
  const isBusy = setAi.isPending || remove.isPending

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
      <img src={image.url} alt="" className="h-16 w-16 rounded object-cover" />
      <div className="flex flex-1 flex-wrap gap-2">
        {[false, true].map((isAiGenerated) => (
          <button
            key={String(isAiGenerated)}
            type="button"
            disabled={isBusy}
            aria-pressed={image.isAiGenerated === isAiGenerated}
            onClick={() => setAi.mutate({ url: image.url, isAiGenerated })}
            className={toggleClass}
          >
            {isAiGenerated ? 'AI-generated' : 'Not AI-generated'}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={isBusy}
        onClick={() => remove.mutate({ url: image.url })}
        aria-label="Remove image"
        className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive disabled:opacity-50"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}
