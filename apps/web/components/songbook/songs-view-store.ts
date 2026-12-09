import { z } from 'zod'

import { PLAY_INSTRUMENT_IDS } from './play-instruments'
import {
  type LastPlayed,
  matchesPlayed,
  PLAYED_WINDOWS,
  type PlayedFilter,
} from './played-when'

const STORE_KEY = 'songs-table-view'

const songsViewSchema = z.object({
  query: z.string().catch(''),
  key: z.string().catch(''),
  artist: z.string().catch(''),
  tag: z.string().catch(''),
  played: z
    .object({
      isPlayed: z.boolean(),
      instrument: z.enum(PLAY_INSTRUMENT_IDS).nullable(),
      within: z.enum(PLAYED_WINDOWS),
    })
    .nullable()
    .catch(null) satisfies z.ZodType<PlayedFilter | null>,
  groupBy: z.enum(['key', 'artist', 'tag']).nullable().catch(null),
})

export type SongsView = z.infer<typeof songsViewSchema>

const DEFAULT_VIEW: SongsView = {
  query: '',
  key: '',
  artist: '',
  tag: '',
  played: null,
  groupBy: null,
}

/** The song list's last search, filters and grouping in this tab. */
export function readSongsView(): SongsView {
  try {
    const stored = window.sessionStorage.getItem(STORE_KEY)
    if (stored === null) return DEFAULT_VIEW
    const parsed = songsViewSchema.safeParse(JSON.parse(stored))
    return parsed.success ? parsed.data : DEFAULT_VIEW
  } catch {
    // No window (server render) or a blocked store: start fresh.
    return DEFAULT_VIEW
  }
}

export function writeSongsView(args: { view: SongsView }): void {
  try {
    window.sessionStorage.setItem(STORE_KEY, JSON.stringify(args.view))
  } catch {
    // A blocked store only means the view resets next visit.
  }
}

type GroupBy = NonNullable<SongsView['groupBy']>

/** What the view needs to know about a song. */
type ViewSong = {
  id: string
  title: string
  key: string | null
  artist: string | null
  tags: string[]
  /** When the signed-in member last played it on each instrument. */
  lastPlayed: LastPlayed
}

/** The songs that pass the view's search and filters, in list order. */
export function filterSongs<T extends ViewSong>(args: {
  songs: T[]
  view: SongsView
}): T[] {
  const { key, artist, tag, played } = args.view
  const needle = args.view.query.trim().toLowerCase()
  const now = Date.now()
  return args.songs.filter((song) => {
    return (
      (!key || song.key === key) &&
      (!played ||
        matchesPlayed({ filter: played, lastPlayed: song.lastPlayed, now })) &&
      (!artist || song.artist === artist) &&
      (!tag || song.tags.includes(tag)) &&
      (!needle ||
        `${song.title} ${song.artist ?? ''}`.toLowerCase().includes(needle))
    )
  })
}

/** Splits songs into A–Z groups by one field; songs without it go last
 * (under `null`). A song with several tags shows under each. */
export function groupSongs<T extends ViewSong>(args: {
  songs: T[]
  by: GroupBy
}): { name: string | null; songs: T[] }[] {
  const groups = new Map<string | null, T[]>()
  for (const song of args.songs) {
    const names =
      args.by === 'tag'
        ? song.tags.length > 0
          ? song.tags
          : [null]
        : [song[args.by]]
    for (const name of names)
      groups.set(name, [...(groups.get(name) ?? []), song])
  }
  return [...groups]
    .map(([name, songs]) => ({ name, songs }))
    .sort((a, b) => {
      return a.name === null
        ? 1
        : b.name === null
          ? -1
          : a.name.localeCompare(b.name)
    })
}

/** Song ids in the order the list shows them; a song in several tag groups
 * counts once. */
export function songIdsInView(args: {
  songs: ViewSong[]
  view: SongsView
}): string[] {
  const matches = filterSongs(args)
  const groups =
    args.view.groupBy === null
      ? [{ songs: matches }]
      : groupSongs({ songs: matches, by: args.view.groupBy })
  return [...new Set(groups.flatMap((g) => g.songs.map((s) => s.id)))]
}
