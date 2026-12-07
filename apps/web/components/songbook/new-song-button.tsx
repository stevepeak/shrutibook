'use client'

import { Plus, Video } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

import { trpc } from '@/lib/trpc'

import { YoutubeImportDialog } from './youtube-import-dialog'

/** "New song" creates an untitled song straight away, then opens it to fill
 * in; "From YouTube" has the assistant fill one in from a video. */
export function NewSongButton() {
  const router = useRouter()
  const utils = trpc.useUtils()
  const [isImportOpen, setIsImportOpen] = useState(false)
  const createSong = trpc.songs.create.useMutation({
    onSuccess: async ({ id }) => {
      await utils.songs.list.invalidate()
      router.push(`/songs/${id}`)
    },
    onError: () => toast.error('Could not add the song — try again.'),
  })

  return (
    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onClick={() => setIsImportOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
      >
        <Video className="h-4 w-4" aria-hidden="true" />
        From YouTube
      </button>
      <button
        type="button"
        onClick={() => {
          return createSong.mutate({
            title: 'Untitled',
            artist: null,
            key: null,
            capo: null,
            meaning: null,
          })
        }}
        disabled={createSong.isPending}
        className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        New song
      </button>
      {isImportOpen && (
        <YoutubeImportDialog onClose={() => setIsImportOpen(false)} />
      )}
    </div>
  )
}
