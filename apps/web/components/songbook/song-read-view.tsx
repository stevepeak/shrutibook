'use client'

import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import type { ReactElement } from 'react'

import { PrevNextSongs } from './prev-next-songs'
import { PlayedButton } from './played-button'
import { type SongMode, SongModeButton } from './song-mode-button'
import { SongReader, type SongReaderSong } from './song-reader'
import { useSongEvent } from './use-song-event'
import { useSongNeighbors } from './use-song-neighbors'

type SongReadViewProps = {
  readonly songId: string
  readonly song: SongReaderSong
  readonly onModeChange: (mode: SongMode) => void
}

/**
 * The song page read-only (a phone's default): read and play it; Edit
 * switches to the form. Opened from an
 * event (`?event=<id>`), it steps through that event's set list; otherwise
 * through the song list as last filtered.
 */
export function SongReadView({
  songId,
  song,
  onModeChange,
}: SongReadViewProps): ReactElement {
  const fromEvent = useSongEvent({ songId })
  const { event } = fromEvent
  const songbook = useSongNeighbors({ songId, isEnabled: event === null })

  return (
    <article className="flex flex-col gap-6 pb-16">
      {/* Cancels `main`'s padding so the bar spans the screen. */}
      <nav className="sticky top-0 z-10 -mx-4 -mt-6 flex items-center gap-2 border-b border-border bg-background px-4 py-3 text-sm sm:-mx-6 sm:px-6 md:-mx-8 md:-mt-10 md:px-8 text-muted-foreground">
        <Link
          href={event ? `/events/${event.id}` : '/songs'}
          className="inline-flex min-w-0 items-center gap-1.5 hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {event
              ? `${event.icon ? `${event.icon} ` : ''}${event.name}`
              : 'Songs'}
          </span>
        </Link>
        <div className="ml-auto flex shrink-0 items-center gap-3">
          {event ? (
            <span className="tabular-nums">
              {fromEvent.at + 1} of {fromEvent.total}
            </span>
          ) : null}
          <PlayedButton songId={songId} />
          <SongModeButton mode="read" onModeChange={onModeChange} />
        </div>
      </nav>

      <SongReader key={songId} song={song} />

      {/* While an event's set list loads, show neither. */}
      {fromEvent.isLoading ? null : (
        <PrevNextSongs
          previous={event ? fromEvent.prev : songbook.prev}
          next={event ? fromEvent.next : songbook.next}
          href={fromEvent.songHref}
        />
      )}
    </article>
  )
}
