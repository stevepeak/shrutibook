'use client'

import type { SongImportStatus } from '@app/db'
import { ExternalLink, Loader2, TriangleAlert, X } from 'lucide-react'
import Link from 'next/link'

import { trpc } from '@/lib/trpc'

interface SongImportBannerProps {
  songId: string
  status: SongImportStatus
  runId: string | null
}

/** While the assistant fills a song in from YouTube, or after it failed. */
export function SongImportBanner({
  songId,
  status,
  runId,
}: SongImportBannerProps) {
  const utils = trpc.useUtils()
  const dismiss = trpc.songImport.dismiss.useMutation({
    onSuccess: () => utils.songs.get.invalidate({ id: songId }),
  })
  const isRunning = status === 'running'

  return (
    <div
      role="status"
      className="mb-4 flex items-center gap-3 rounded-lg border border-border bg-muted px-4 py-3 text-sm"
    >
      {isRunning ? (
        <Loader2
          className="h-4 w-4 shrink-0 animate-spin text-primary"
          aria-hidden="true"
        />
      ) : (
        <TriangleAlert
          className="h-4 w-4 shrink-0 text-destructive"
          aria-hidden="true"
        />
      )}
      <p className="min-w-0 flex-1">
        {isRunning
          ? 'The assistant is working this song out from the video — lyrics and chords will appear here when it’s done.'
          : 'The assistant couldn’t finish this song. Whatever it found is saved; fill in the rest by hand.'}
      </p>
      {runId && (
        <Link
          href={`/workflows/runs/${runId}`}
          title="Inspect in 007"
          aria-label="Inspect in 007"
          className="rounded-md p-1 text-muted-foreground hover:bg-background hover:text-foreground"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
      {!isRunning && (
        <button
          type="button"
          onClick={() => dismiss.mutate({ id: songId })}
          disabled={dismiss.isPending}
          aria-label="Dismiss"
          className="rounded-md p-1 text-muted-foreground hover:bg-background hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
