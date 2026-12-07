import { z } from 'zod'

/**
 * "New song → From YouTube" wire contract — shared by the web app (tRPC), the
 * workflows Worker (starts the run, and its hooks mark the song done) and the
 * 007 host (the `song_import` trigger).
 */

/** 007 event that fills a new song in from a YouTube video. */
export const SONG_IMPORT_TRIGGER_KIND = 'song_import'

/** The `song_import` trigger's input — what the 007 workflow sees. */
export const songImportTriggerInputSchema = z.object({
  /** The song to fill in — already created, with the link saved on it. */
  songId: z.string(),
  youtubeUrl: z.string(),
  /** The video's title and channel, from YouTube's oEmbed. */
  videoTitle: z.string(),
  channel: z.string(),
})
export type SongImportTriggerInput = z.infer<
  typeof songImportTriggerInputSchema
>

/**
 * The 11-character video id in a YouTube link — watch, youtu.be, shorts,
 * embed or live — or `null` when it isn't one.
 */
export function youtubeVideoId(args: { url: string }): string | null {
  let parsed: URL
  try {
    parsed = new URL(args.url.trim())
  } catch {
    return null
  }
  const host = parsed.hostname.replace(/^(?:www\.|m\.|music\.)/, '')
  const id =
    host === 'youtu.be'
      ? parsed.pathname.split('/')[1]
      : host === 'youtube.com' || host === 'youtube-nocookie.com'
        ? (parsed.searchParams.get('v') ??
          parsed.pathname.match(/^\/(?:shorts|embed|live)\/([^/?]+)/)?.[1])
        : undefined
  return id && /^[\w-]{11}$/.test(id) ? id : null
}
