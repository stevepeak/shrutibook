'use client'

import { useSearchParams } from 'next/navigation'

import { trpc } from '@/lib/trpc'

type Neighbor = { id: string; title: string }

type SongEvent = {
  /** The event this song was opened from, once loaded and when the song is
   * on its set list. */
  event: { id: string; name: string; icon: string | null } | null
  /** Still loading the event named by `?event=`. */
  isLoading: boolean
  /** This song's place on the set list (0-based), or -1. */
  at: number
  total: number
  prev: Neighbor | null
  next: Neighbor | null
  /** A song's URL that keeps the event context. */
  songHref: (songId: string) => string
}

/**
 * The event a song page was opened from (`?event=<id>`), so the page can link
 * back to it and step through its set list. `event` is null when there's no
 * param, or the song isn't on that event's set list.
 */
export function useSongEvent(args: { songId: string }): SongEvent {
  const eventId = useSearchParams().get('event')
  const query = trpc.events.get.useQuery(
    { id: eventId ?? '' },
    { enabled: eventId !== null, retry: false },
  )
  const setList = query.data?.songs ?? []
  const at = setList.findIndex((s) => s.id === args.songId)
  const isInEvent = query.data !== undefined && at !== -1
  const sibling = (index: number): Neighbor | null => {
    const found = isInEvent ? setList[index] : undefined
    return found ? { id: found.id, title: found.title } : null
  }
  return {
    event:
      isInEvent && query.data
        ? {
            id: query.data.id,
            name: query.data.name,
            icon: query.data.icon ?? null,
          }
        : null,
    isLoading: eventId !== null && query.isLoading,
    at,
    total: setList.length,
    prev: sibling(at - 1),
    next: sibling(at + 1),
    songHref: (songId) => {
      return isInEvent
        ? `/songs/${songId}?event=${eventId}`
        : `/songs/${songId}`
    },
  }
}
