import { and, eq, schema } from '@app/db'
import { youtubeVideoId } from '@app/workflows-client'
import { TRPCError } from '@trpc/server'
import { z } from 'zod'

import { bandProcedure, router } from './trpc'

const oEmbedSchema = z.object({ title: z.string(), author_name: z.string() })

/** A public video's title and channel — YouTube's oEmbed needs no key. */
async function videoInfo(args: {
  videoId: string
}): Promise<{ title: string; channel: string }> {
  const watchUrl = `https://www.youtube.com/watch?v=${args.videoId}`
  const res = await fetch(
    `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl)}`,
  )
  if (!res.ok) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Could not find that video — is it public?',
    })
  }
  const info = oEmbedSchema.parse(await res.json())
  return { title: info.title, channel: info.author_name }
}

/**
 * "New song → From YouTube": creates the song straight away, then a 007
 * `song_import` run fills it in (see @app/wf-host `song-import.ts`).
 */
export const songImportRouter = router({
  fromYoutube: bandProcedure
    .input(z.object({ url: z.string().trim().max(500) }))
    .mutation(async ({ ctx, input }) => {
      const videoId = youtubeVideoId({ url: input.url })
      if (!videoId) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'That isn’t a YouTube video link.',
        })
      }
      const video = await videoInfo({ videoId })
      const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}`
      const id = crypto.randomUUID()
      const now = new Date()
      await ctx.db.insert(schema.song).values({
        id,
        bandId: ctx.band.id,
        // The agent replaces it with the song's real title.
        title: video.title.slice(0, 200),
        youtubeUrl,
        importStatus: 'running',
        createdAt: now,
        updatedAt: now,
      })
      let workflowRunId: string
      try {
        ;({ workflowRunId } = await ctx.workflows.songImport({
          actorId: ctx.user.id,
          trigger: {
            songId: id,
            youtubeUrl,
            videoTitle: video.title,
            channel: video.channel,
          },
        }))
      } catch (error) {
        // Otherwise the song would say "importing" forever.
        await ctx.db
          .update(schema.song)
          .set({ importStatus: 'failed' })
          .where(eq(schema.song.id, id))
        throw error
      }
      await ctx.db
        .update(schema.song)
        .set({ importRunId: workflowRunId })
        .where(eq(schema.song.id, id))
      return { id }
    }),

  /** Hides a failed import's notice; the song stays as it is. */
  dismiss: bandProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(schema.song)
        .set({ importStatus: null })
        .where(
          and(
            eq(schema.song.id, input.id),
            eq(schema.song.bandId, ctx.band.id),
          ),
        )
      return { id: input.id }
    }),
})
