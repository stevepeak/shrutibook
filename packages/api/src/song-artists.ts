import { and, asc, type DB, eq, inArray, schema, sql } from '@app/db'
import { TRPCError } from '@trpc/server'

/** Artists per song; 3 bound parameters per inserted row. */
export const MAX_SONG_ARTISTS = 10

/**
 * Who a song is by, for display: its artists' names in credit order joined
 * with ", ", or `null` for none. Select it as `artist` wherever `song` is in
 * the query, unaliased: Drizzle can render a column without its table, which
 * would bind to `artist.id` here, so `song.id` is spelled out.
 */
export const songArtistNames = sql<string | null>`(
  select group_concat(name, ', ') from (
    select a.name from song_artist sa
    join artist a on a.id = sa.artist_id
    where sa.song_id = song.id
    order by sa.position
  )
)`

/** A song's artist ids, in credit order. */
export async function readSongArtistIds(args: {
  db: DB
  songId: string
}): Promise<string[]> {
  const rows = await args.db
    .select({ artistId: schema.songArtist.artistId })
    .from(schema.songArtist)
    .where(eq(schema.songArtist.songId, args.songId))
    .orderBy(asc(schema.songArtist.position))
  return rows.map((row) => row.artistId)
}

/** Replaces the song's artists; the array order is the credit order. */
export async function setSongArtists(args: {
  db: DB
  songId: string
  bandId: string
  artistIds: string[]
}): Promise<void> {
  const { db } = args
  // An artist listed twice keeps their first place.
  const artistIds = [...new Set(args.artistIds)]
  if (artistIds.length > 0) {
    const owned = await db
      .select({ id: schema.artist.id })
      .from(schema.artist)
      .where(
        and(
          eq(schema.artist.bandId, args.bandId),
          inArray(schema.artist.id, artistIds),
        ),
      )
    if (owned.length !== artistIds.length) {
      throw new TRPCError({ code: 'NOT_FOUND' })
    }
  }

  const clear = db
    .delete(schema.songArtist)
    .where(eq(schema.songArtist.songId, args.songId))
  if (artistIds.length === 0) {
    await clear
    return
  }
  await db.batch([
    clear,
    db.insert(schema.songArtist).values(
      artistIds.map((artistId, position) => ({
        songId: args.songId,
        artistId,
        position,
      })),
    ),
  ])
}
