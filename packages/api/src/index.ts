import { artistsRouter } from './artists'
import { brandRouter } from './brand'
import { listBands, pickBand } from './band'
import { chatRouter } from './chat'
import { chordsRouter } from './chords'
import { communityEventsRouter } from './community-events'
import { eventTodosRouter } from './event-todos'
import { eventsRouter } from './events'
import { fansRouter } from './fans'
import { notificationsRouter } from './notifications'
import { publicEventsRouter } from './public-events'
import { instrumentsRouter, samplesRouter } from './samples'
import { siteRouter } from './site'
import { songImportRouter } from './song-import'
import { songMediaRouter } from './song-media'
import { songPlaysRouter } from './song-plays'
import { songsRouter } from './songs'
import { tagsRouter } from './tags'
import { createCallerFactory, protectedProcedure, router } from './trpc'

export type { Context, SessionUser } from './context'
export {
  type Band,
  BAND_ROLES,
  type BandRole,
  findBandByHandle,
  isBandMember,
  resolveBand,
} from './band'
export { bandHandleSchema, RESERVED_HANDLES } from './band-handle'
export {
  type SampleLabel,
  sampleLabelColumns,
  sampleLabelSchema,
} from './samples'
export { artistFields, artistPatchFields } from './artists'
export {
  communityEventFields,
  createCommunityEvent,
  MAX_COMMUNITY_EVENT_IMAGES,
} from './community-events'
export { fanFields, fanPatchFields } from './fans'
export {
  eventFields,
  eventPatchFields,
  MAX_EVENT_ARTISTS,
  MAX_EVENT_SONGS,
} from './events'
export { MAX_SONG_ARTISTS } from './song-artists'
export { songFields, songPatchFields } from './songs'
export {
  isNotificationEnabled,
  NOTIFICATION_CATEGORIES,
  type NotificationCategory,
  notificationCategorySchema,
  setNotificationPreference,
} from './notifications'

const meRouter = router({
  /** The signed-in user, the band they work in (`null` before onboarding)
   * and every band they belong to. Also backs the MCP `whoami` tool. */
  whoami: protectedProcedure.query(async ({ ctx }) => {
    const bands = await listBands({ db: ctx.db, userId: ctx.user.id })
    const band = pickBand({ bands, preferredBandId: ctx.user.activeBandId })
    return { user: ctx.user, band, bands }
  }),
})

export const appRouter = router({
  me: meRouter,
  notifications: notificationsRouter,
  chat: chatRouter,
  songs: songsRouter,
  songMedia: songMediaRouter,
  songPlays: songPlaysRouter,
  songImport: songImportRouter,
  events: eventsRouter,
  eventTodos: eventTodosRouter,
  publicEvents: publicEventsRouter,
  communityEvents: communityEventsRouter,
  artists: artistsRouter,
  fans: fansRouter,
  brand: brandRouter,
  samples: samplesRouter,
  instruments: instrumentsRouter,
  chords: chordsRouter,
  tags: tagsRouter,
  site: siteRouter,
})

// Export type router type signature,
// NOT the router itself.
export type AppRouter = typeof appRouter

/** Server-side caller (route handlers, the app MCP). */
export const createCaller = createCallerFactory(appRouter)
