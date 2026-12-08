import { and, desc, eq, schema } from '@app/db'
import { TRPCError } from '@trpc/server'
import { z } from 'zod'

import { bandProcedure, router } from './trpc'

/** Enough history for "how often"; older plays still count toward lastPlayed. */
const MAX_LISTED_PLAYS = 200

/** The signed-in member's own plays of the band's songs. */
export const songPlaysRouter = router({
  /** This member's plays of one song, newest first. */
  list: bandProcedure
    .input(z.object({ songId: z.string() }))
    .query(async ({ ctx, input }) => {
      const plays = await ctx.db
        .select({
          id: schema.songPlay.id,
          instrument: schema.songPlay.instrument,
          playedAt: schema.songPlay.playedAt,
        })
        .from(schema.songPlay)
        .where(
          and(
            eq(schema.songPlay.songId, input.songId),
            eq(schema.songPlay.userId, ctx.user.id),
            eq(schema.songPlay.bandId, ctx.band.id),
          ),
        )
        .orderBy(desc(schema.songPlay.playedAt))
        .limit(MAX_LISTED_PLAYS)
      // Plain ms: the client has no superjson to revive Dates.
      return plays.map((p) => ({ ...p, playedAt: p.playedAt.getTime() }))
    }),

  /** Logs that this member just played the song. */
  log: bandProcedure
    .input(
      z.object({
        songId: z.string(),
        instrument: z.enum(schema.PLAY_INSTRUMENTS).default('guitar'),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [song] = await ctx.db
        .select({ id: schema.song.id })
        .from(schema.song)
        .where(
          and(
            eq(schema.song.id, input.songId),
            eq(schema.song.bandId, ctx.band.id),
          ),
        )
        .limit(1)
      if (!song) throw new TRPCError({ code: 'NOT_FOUND' })
      const id = crypto.randomUUID()
      await ctx.db.insert(schema.songPlay).values({
        id,
        bandId: ctx.band.id,
        songId: song.id,
        userId: ctx.user.id,
        instrument: input.instrument,
        playedAt: new Date(),
      })
      return { id }
    }),

  /** Removes one of this member's plays, e.g. one logged by mistake. */
  delete: bandProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .delete(schema.songPlay)
        .where(
          and(
            eq(schema.songPlay.id, input.id),
            eq(schema.songPlay.userId, ctx.user.id),
          ),
        )
      return { ok: true }
    }),
})
