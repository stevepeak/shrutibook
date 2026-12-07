'use client'

import { X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'

import {
  AssistantConnectBanner,
  useAssistantConnection,
} from '@/components/chat/assistant-connect-banner'
import { trpc } from '@/lib/trpc'

interface YoutubeImportDialogProps {
  onClose: () => void
}

/** Paste a YouTube link; the song is created and the assistant fills it in. */
export function YoutubeImportDialog({ onClose }: YoutubeImportDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const router = useRouter()
  const utils = trpc.useUtils()
  const [url, setUrl] = useState('')
  const connection = useAssistantConnection()
  // The import edits the song through the app MCP, as you.
  const isConnected = connection.data?.state === 'connected'
  const importSong = trpc.songImport.fromYoutube.useMutation({
    onSuccess: async ({ id }) => {
      await utils.songs.list.invalidate()
      router.push(`/songs/${id}`)
    },
    onError: (error) => toast.error(error.message),
  })

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  return createPortal(
    <dialog
      ref={ref}
      onClose={onClose}
      // A click on the backdrop lands on the <dialog> itself.
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close()
      }}
      className="m-auto w-full max-w-md overflow-hidden rounded-xl border bg-background p-0 text-foreground shadow-xl"
    >
      <AssistantConnectBanner message="The assistant fills the song in as you, so connect it first." />
      <form
        className="flex flex-col gap-4 p-5"
        onSubmit={(e) => {
          e.preventDefault()
          importSong.mutate({ url })
        }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Song from YouTube</h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Close"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <p className="text-sm text-muted-foreground">
          Paste a link to the song. The assistant reads the video, looks for its
          lyrics and chords on the web, and fills the song in — it takes a
          minute or two.
        </p>
        <input
          type="url"
          required
          autoFocus
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=…"
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={
            !isConnected || importSong.isPending || importSong.isSuccess
          }
          className="self-end rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
        >
          {importSong.isPending || importSong.isSuccess
            ? 'Adding…'
            : 'Add song'}
        </button>
      </form>
    </dialog>,
    document.body,
  )
}
